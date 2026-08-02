import * as React from 'react';
import { Eye, Trash2, MoreVertical, ArrowUpDown, SlidersHorizontal } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

export function PaymentTable({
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
  onDelete,
}) {
  const [activeActionsRowId, setActiveActionsRowId] = React.useState(null);
  const dropdownRef = React.useRef(null);

  React.useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setActiveActionsRowId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const totalPages = Math.ceil(total / pageSize);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'pending':
        return 'warning';
      case 'failed':
      case 'cancelled':
        return 'danger';
      default:
        return 'default';
    }
  };

  const formatMethodLabel = (method) => {
    switch (method) {
      case 'bank_transfer': return 'Bank Transfer';
      case 'cheque': return 'Cheque';
      case 'upi': return 'UPI';
      case 'credit_card': return 'Credit Card';
      case 'cash': return 'Cash';
      default: return 'Other';
    }
  };

  return (
    <div className="space-y-4" ref={dropdownRef}>
      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm transition-all duration-300">
        <div className="overflow-x-auto relative min-h-[200px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 sticky top-0 z-10 backdrop-blur-sm">
                <th className="p-4 cursor-pointer select-none" onClick={() => onSortChange('paymentNumber')}>
                  <div className="flex items-center gap-1">
                    Payment Number
                    <ArrowUpDown className="h-3.5 w-3.5 opacity-60" />
                  </div>
                </th>
                <th className="p-4">Invoice Number</th>
                <th className="p-4">Vendor</th>
                <th className="p-4 text-right cursor-pointer select-none" onClick={() => onSortChange('amount')}>
                  <div className="flex items-center gap-1 justify-end">
                    Paid Amount
                    <ArrowUpDown className="h-3.5 w-3.5 opacity-60" />
                  </div>
                </th>
                <th className="p-4">Payment Date</th>
                <th className="p-4">Method</th>
                <th className="p-4">Transaction ID</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="p-4"><div className="h-4 bg-slate-200 rounded w-24" /></td>
                    <td className="p-4"><div className="h-4 bg-slate-200 rounded w-20" /></td>
                    <td className="p-4"><div className="h-4 bg-slate-200 rounded w-28" /></td>
                    <td className="p-4"><div className="h-4 bg-slate-200 rounded w-16 ml-auto" /></td>
                    <td className="p-4"><div className="h-4 bg-slate-200 rounded w-20" /></td>
                    <td className="p-4"><div className="h-4 bg-slate-200 rounded w-20" /></td>
                    <td className="p-4"><div className="h-4 bg-slate-200 rounded w-24" /></td>
                    <td className="p-4"><div className="h-5 bg-slate-200 rounded w-16" /></td>
                    <td className="p-4"><div className="h-6 bg-slate-200 rounded w-8 mx-auto" /></td>
                  </tr>
                ))
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-10">
                    <p className="text-slate-400 font-medium">No payments found.</p>
                  </td>
                </tr>
              ) : (
                data.map((row, idx) => {
                  const showMenu = activeActionsRowId === row.id;

                  return (
                    <tr
                      key={row.id}
                      className={`hover:bg-slate-50/50 transition-colors duration-200 ${
                        idx % 2 === 0 ? '' : 'bg-slate-50/20'
                      }`}
                    >
                      <td
                        className="p-4 font-mono font-semibold text-slate-900 hover:text-brand-600 cursor-pointer"
                        onClick={() => onViewDetails(row)}
                      >
                        {row.paymentNumber}
                      </td>

                      <td className="p-4 font-mono text-slate-700">{row.invoiceNumber}</td>
                      <td className="p-4 text-slate-800 font-medium">{row.vendorName}</td>

                      <td className="p-4 text-right font-mono font-bold text-emerald-700">
                        {formatCurrency(row.amount)}
                      </td>

                      <td className="p-4 text-slate-600">{row.paymentDate}</td>
                      <td className="p-4 text-slate-700 font-medium">{formatMethodLabel(row.paymentMethod)}</td>
                      <td className="p-4 font-mono text-slate-600">{row.transactionId || '—'}</td>

                      <td className="p-4">
                        <Badge variant={getStatusBadgeVariant(row.status)} className="capitalize">
                          {row.status}
                        </Badge>
                      </td>

                      <td className="p-4 text-center relative">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 rounded-full"
                          onClick={() => setActiveActionsRowId(activeActionsRowId === row.id ? null : row.id)}
                        >
                          <MoreVertical className="h-4 w-4 text-slate-500" />
                        </Button>

                        {showMenu && (
                          <div className="absolute right-4 mt-1 w-40 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 z-30 text-left space-y-0.5 animate-slide-in">
                            <button
                              onClick={() => {
                                onViewDetails(row);
                                setActiveActionsRowId(null);
                              }}
                              className="flex items-center w-full px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 rounded-lg"
                            >
                              <Eye className="h-3.5 w-3.5 mr-2 text-slate-400" />
                              View Detail
                            </button>
                            {onDelete && (
                              <button
                                onClick={() => {
                                  onDelete(row);
                                  setActiveActionsRowId(null);
                                }}
                                className="flex items-center w-full px-2.5 py-1.5 text-xs text-rose-700 hover:bg-rose-50 rounded-lg"
                              >
                                <Trash2 className="h-3.5 w-3.5 mr-2 text-rose-500" />
                                Cancel Payment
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
      </div>
    </div>
  );
}
