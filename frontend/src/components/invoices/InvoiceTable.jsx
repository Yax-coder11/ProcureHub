import * as React from 'react';
import {
  MoreVertical,
  Eye,
  Edit2,
  CheckCircle,
  CheckCircle2,
  XCircle,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowUpDown,
  SlidersHorizontal,
  Building2,
  CreditCard,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

export function InvoiceTable({
  data,
  isLoading,
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  sortBy,
  sortOrder,
  onSortChange,
  onViewDetails,
  onEdit,
  onDelete,
  onVerify,
  onMarkPaid,
  onCancel,
  selectedRows,
  setSelectedRows,
  onBulkAction,
}) {
  const [activeActionsRowId, setActiveActionsRowId] = React.useState(null);
  const [showColumnDropdown, setShowColumnDropdown] = React.useState(false);

  const [visibleColumns, setVisibleColumns] = React.useState({
    invoiceNumber: true,
    purchaseOrderNumber: true,
    vendorName: true,
    amount: true,
    invoiceDate: true,
    dueDate: true,
    paymentStatus: true,
    paymentDate: true,
  });

  const dropdownRef = React.useRef(null);

  React.useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setActiveActionsRowId(null);
        setShowColumnDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const totalPages = Math.ceil(total / pageSize);

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);

  const formatDate = (val) => {
    if (!val) return '—';
    const d = new Date(val);
    if (isNaN(d)) return val;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'paid':        return 'success';
      case 'verified':    return 'info';
      case 'partially_paid':
      case 'pending_payment': return 'warning';
      case 'overdue':     return 'danger';
      case 'cancelled':   return 'danger';
      case 'submitted':
      case 'pending':     return 'warning';
      default:            return 'default';
    }
  };

  const getStatusLabel = (status) =>
    status ? status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '—';

  /** Returns true when the action menu should show "Mark as Paid" */
  const isPayable = (status) =>
    ['pending_payment', 'verified', 'submitted', 'pending', 'partially_paid'].includes(status);

  /** Returns true when the action menu should show "Verify" */
  const isVerifiable = (status) =>
    ['submitted', 'pending', 'pending_payment'].includes(status);

  const handleSelectAll = (checked) => {
    if (checked) setSelectedRows(data.map((row) => row.id));
    else setSelectedRows([]);
  };

  const handleSelectRow = (id, checked) => {
    if (checked) setSelectedRows([...selectedRows, id]);
    else setSelectedRows(selectedRows.filter((rid) => rid !== id));
  };

  const COLUMN_LABELS = {
    invoiceNumber: 'Invoice Number',
    purchaseOrderNumber: 'PO Number',
    vendorName: 'Vendor',
    amount: 'Amount',
    invoiceDate: 'Invoice Date',
    dueDate: 'Due Date',
    paymentStatus: 'Payment Status',
    paymentDate: 'Payment Date',
  };

  return (
    <div className="space-y-4" ref={dropdownRef}>
      {/* Bulk actions bar + column selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {selectedRows.length > 0 && (
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1 text-xs">
              <span className="font-semibold text-brand-600 dark:text-brand-400">{selectedRows.length} selected</span>
              <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1" />
              <button
                onClick={() => onBulkAction('mark_paid', selectedRows)}
                className="hover:text-emerald-600 font-medium px-1"
              >
                Mark Paid
              </button>
              <button
                onClick={() => onBulkAction('cancel', selectedRows)}
                className="hover:text-rose-600 font-medium px-1"
              >
                Cancel
              </button>
              <button
                onClick={() => onBulkAction('delete', selectedRows)}
                className="hover:text-rose-700 font-medium px-1"
              >
                Delete
              </button>
            </div>
          )}
        </div>

        <div className="relative self-end sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowColumnDropdown(!showColumnDropdown)}
            className="text-xs gap-1.5 dark:border-slate-800 dark:text-slate-350 dark:hover:bg-slate-800"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Columns
          </Button>

          {showColumnDropdown && (
            <div className="absolute right-0 mt-1.5 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-2.5 z-40 space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block px-1">
                Toggle Columns
              </span>
              {Object.keys(visibleColumns).map((col) => (
                <label
                  key={col}
                  className="flex items-center space-x-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-850 px-2 py-1 rounded-md cursor-pointer text-slate-700 dark:text-slate-300"
                >
                  <input
                    type="checkbox"
                    checked={visibleColumns[col]}
                    onChange={(e) => setVisibleColumns({ ...visibleColumns, [col]: e.target.checked })}
                    className="rounded text-brand-600 focus:ring-brand-500 h-3.5 w-3.5 border-slate-300"
                  />
                  <span>{COLUMN_LABELS[col]}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm">
        <div className="overflow-x-auto relative min-h-[200px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr 
                className="border-b sticky top-0 z-10 backdrop-blur-sm"
                style={{
                  backgroundColor: '#F8FAFC',
                  borderBottom: '1px solid #E5E7EB',
                  color: '#334155'
                }}
              >
                <th className="p-4 w-12 text-center">
                  <input
                    type="checkbox"
                    checked={data.length > 0 && selectedRows.length === data.length}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="rounded text-brand-600 focus:ring-brand-500 h-4 w-4 border-slate-300"
                    title="Select All"
                  />
                </th>
                {visibleColumns.invoiceNumber && (
                  <th className="p-4 cursor-pointer select-none whitespace-nowrap" onClick={() => onSortChange('invoiceNumber')}>
                    <div className="flex items-center gap-1">Invoice Number <ArrowUpDown className="h-3.5 w-3.5 opacity-60" /></div>
                  </th>
                )}
                {visibleColumns.purchaseOrderNumber && (
                  <th className="p-4 cursor-pointer select-none whitespace-nowrap" onClick={() => onSortChange('purchaseOrderNumber')}>
                    <div className="flex items-center gap-1">PO Number <ArrowUpDown className="h-3.5 w-3.5 opacity-60" /></div>
                  </th>
                )}
                {visibleColumns.vendorName && (
                  <th className="p-4 cursor-pointer select-none whitespace-nowrap" onClick={() => onSortChange('vendorName')}>
                    <div className="flex items-center gap-1">Vendor <ArrowUpDown className="h-3.5 w-3.5 opacity-60" /></div>
                  </th>
                )}
                {visibleColumns.amount && (
                  <th className="p-4 cursor-pointer select-none text-right whitespace-nowrap" onClick={() => onSortChange('amount')}>
                    <div className="flex items-center gap-1 justify-end">Amount <ArrowUpDown className="h-3.5 w-3.5 opacity-60" /></div>
                  </th>
                )}
                {visibleColumns.invoiceDate && (
                  <th className="p-4 cursor-pointer select-none whitespace-nowrap" onClick={() => onSortChange('createdAt')}>
                    <div className="flex items-center gap-1">Invoice Date <ArrowUpDown className="h-3.5 w-3.5 opacity-60" /></div>
                  </th>
                )}
                {visibleColumns.dueDate && (
                  <th className="p-4 cursor-pointer select-none whitespace-nowrap" onClick={() => onSortChange('dueDate')}>
                    <div className="flex items-center gap-1">Due Date <ArrowUpDown className="h-3.5 w-3.5 opacity-60" /></div>
                  </th>
                )}
                {visibleColumns.paymentStatus && <th className="p-4 whitespace-nowrap">Payment Status</th>}
                {visibleColumns.paymentDate && <th className="p-4 whitespace-nowrap">Payment Date</th>}
                <th className="p-4 text-center whitespace-nowrap">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="p-4"><div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-4 mx-auto" /></td>
                    {visibleColumns.invoiceNumber && <td className="p-4"><div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-24" /></td>}
                    {visibleColumns.purchaseOrderNumber && <td className="p-4"><div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-24" /></td>}
                    {visibleColumns.vendorName && <td className="p-4"><div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-28" /></td>}
                    {visibleColumns.amount && <td className="p-4"><div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-16 ml-auto" /></td>}
                    {visibleColumns.invoiceDate && <td className="p-4"><div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-20" /></td>}
                    {visibleColumns.dueDate && <td className="p-4"><div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-20" /></td>}
                    {visibleColumns.paymentStatus && <td className="p-4"><div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-20" /></td>}
                    {visibleColumns.paymentDate && <td className="p-4"><div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-20" /></td>}
                    <td className="p-4"><div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-8 mx-auto" /></td>
                  </tr>
                ))
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2">
                      <CreditCard className="h-8 w-8 text-slate-300 dark:text-slate-700" />
                      <p className="text-slate-400 dark:text-slate-500 font-medium">No invoices found.</p>
                      <p className="text-xs text-slate-300 dark:text-slate-600">Invoices will appear here once vendors generate them against accepted purchase orders.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                data.map((row, idx) => {
                  const isChecked = selectedRows.includes(row.id);
                  const showMenu = activeActionsRowId === row.id;
                  const isPaid = row.status === 'paid';

                  return (
                    <tr
                      key={row.id}
                      className={`hover:bg-slate-50/50 dark:hover:bg-slate-850/10 transition-colors duration-200 ${
                        idx % 2 === 0 ? '' : 'bg-slate-50/20 dark:bg-slate-900/10'
                      } ${isPaid ? 'opacity-80' : ''}`}
                    >
                      {/* Checkbox */}
                      <td className="p-4 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => handleSelectRow(row.id, e.target.checked)}
                          className="rounded text-brand-600 focus:ring-brand-500 h-4 w-4 border-slate-300"
                        />
                      </td>

                      {/* Invoice Number */}
                      {visibleColumns.invoiceNumber && (
                        <td
                          className="p-4 font-mono font-semibold text-slate-900 dark:text-slate-100 hover:text-brand-600 dark:hover:text-brand-400 cursor-pointer"
                          onClick={() => onViewDetails(row)}
                        >
                          {row.invoiceNumber}
                        </td>
                      )}

                      {/* PO Number */}
                      {visibleColumns.purchaseOrderNumber && (
                        <td className="p-4 font-mono text-slate-600 dark:text-slate-400">
                          {row.purchaseOrderNumber || '—'}
                        </td>
                      )}

                      {/* Vendor Name */}
                      {visibleColumns.vendorName && (
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
                            <span className="font-medium text-slate-800 dark:text-slate-300 truncate max-w-[140px]">
                              {row.vendorName || '—'}
                            </span>
                          </div>
                        </td>
                      )}

                      {/* Amount */}
                      {visibleColumns.amount && (
                        <td className="p-4 text-right font-mono font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {formatCurrency(row.amount)}
                        </td>
                      )}

                      {/* Invoice Date */}
                      {visibleColumns.invoiceDate && (
                        <td className="p-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatDate(row.createdAt)}
                        </td>
                      )}

                      {/* Due Date */}
                      {visibleColumns.dueDate && (
                        <td className="p-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatDate(row.dueDate)}
                        </td>
                      )}

                      {/* Payment Status */}
                      {visibleColumns.paymentStatus && (
                        <td className="p-4">
                          <Badge variant={getStatusBadgeVariant(row.status)} className="capitalize whitespace-nowrap">
                            {getStatusLabel(row.status)}
                          </Badge>
                        </td>
                      )}

                      {/* Payment Date */}
                      {visibleColumns.paymentDate && (
                        <td className="p-4 whitespace-nowrap">
                          {isPaid && row.paymentDate ? (
                            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              {formatDate(row.paymentDate)}
                            </span>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-600">—</span>
                          )}
                        </td>
                      )}

                      {/* Actions */}
                      <td className="p-4 text-center relative">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 rounded-full dark:hover:bg-slate-800"
                          onClick={() => setActiveActionsRowId(activeActionsRowId === row.id ? null : row.id)}
                        >
                          <MoreVertical className="h-4 w-4 text-slate-500" />
                        </Button>

                        {showMenu && (
                          <div className="absolute right-4 mt-1 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-1.5 z-30 text-left space-y-0.5 animate-slide-in">
                            {/* View Invoice */}
                            <button
                              onClick={() => { onViewDetails(row); setActiveActionsRowId(null); }}
                              className="flex items-center w-full px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-lg"
                            >
                              <Eye className="h-3.5 w-3.5 mr-2 text-slate-400" />
                              View Invoice
                            </button>

                            {/* Edit Notes — only for non-paid, non-cancelled */}
                            {row.status !== 'paid' && row.status !== 'cancelled' && (
                              <button
                                onClick={() => { onEdit(row); setActiveActionsRowId(null); }}
                                className="flex items-center w-full px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-lg"
                              >
                                <Edit2 className="h-3.5 w-3.5 mr-2 text-slate-400" />
                                Edit Notes
                              </button>
                            )}

                            {/* Verify Invoice — only for verifiable statuses */}
                            {isVerifiable(row.status) && onVerify && (
                              <button
                                onClick={() => { onVerify(row); setActiveActionsRowId(null); }}
                                className="flex items-center w-full px-2.5 py-1.5 text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-lg"
                              >
                                <CheckCircle className="h-3.5 w-3.5 mr-2 text-blue-500" />
                                Verify Invoice
                              </button>
                            )}

                            {/* Mark as Paid — only for payable statuses */}
                            {isPayable(row.status) && onMarkPaid && (
                              <button
                                onClick={() => { onMarkPaid(row); setActiveActionsRowId(null); }}
                                className="flex items-center w-full px-2.5 py-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded-lg"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 mr-2 text-emerald-500" />
                                Mark as Paid
                              </button>
                            )}

                            {/* Paid badge (disabled) when already paid */}
                            {isPaid && (
                              <div className="flex items-center w-full px-2.5 py-1.5 text-xs text-emerald-600 dark:text-emerald-500 rounded-lg opacity-70 cursor-default">
                                <ShieldCheck className="h-3.5 w-3.5 mr-2 text-emerald-500" />
                                Paid{row.paymentDate ? ` · ${formatDate(row.paymentDate)}` : ''}
                              </div>
                            )}

                            {/* Cancel — only if not already paid or cancelled */}
                            {row.status !== 'cancelled' && row.status !== 'paid' && onCancel && (
                              <button
                                onClick={() => { onCancel(row); setActiveActionsRowId(null); }}
                                className="flex items-center w-full px-2.5 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg"
                              >
                                <XCircle className="h-3.5 w-3.5 mr-2 text-rose-500" />
                                Cancel Invoice
                              </button>
                            )}

                            {/* Delete */}
                            {onDelete && (
                              <button
                                onClick={() => { onDelete(row); setActiveActionsRowId(null); }}
                                className="flex items-center w-full px-2.5 py-1.5 text-xs text-rose-700 dark:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg"
                              >
                                <Trash2 className="h-3.5 w-3.5 mr-2 text-rose-500" />
                                Delete
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div 
          className="px-4 py-3 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          style={{
            backgroundColor: '#FFFFFF',
            borderTop: '1px solid #E5E7EB',
            color: '#334155'
          }}
        >
          <div className="flex items-center space-x-2.5">
            <span className="text-xs font-semibold" style={{ color: '#334155' }}>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-8 border rounded-md px-1.5 py-0.5 text-xs focus:ring-brand-500 focus:border-brand-500"
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E5E7EB',
                color: '#334155'
              }}
              title="Rows per page"
            >
              {[5, 10, 20, 50].map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
            <span className="text-xs">
              Showing {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
            </span>
          </div>

          <div className="flex items-center space-x-1.5 self-center sm:self-auto">
            <Button variant="outline" size="sm" className="h-8 w-8 p-0" disabled={page === 1} onClick={() => onPageChange(1)}>
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0" disabled={page === 1} onClick={() => onPageChange(page - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-xs font-semibold px-2" style={{ color: '#334155' }}>
              Page {page} of {totalPages || 1}
            </span>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0" disabled={page === totalPages || totalPages === 0} onClick={() => onPageChange(page + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0" disabled={page === totalPages || totalPages === 0} onClick={() => onPageChange(totalPages)}>
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
