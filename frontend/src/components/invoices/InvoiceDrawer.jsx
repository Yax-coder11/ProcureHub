import * as React from 'react';
import { Drawer } from '../ui/drawer';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  Calendar,
  CreditCard,
  FileText,
  ShieldCheck,
  History,
  Download,
  Building2,
  CheckCircle2,
} from 'lucide-react';

export function InvoiceDrawer({ isOpen, onClose, invoice, onMarkPaid, isMarkingPaid }) {
  if (!invoice) return null;

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);

  const formatDate = (val) => {
    if (!val) return '—';
    const d = new Date(val);
    if (isNaN(d)) return val;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const formatDateShort = (val) => {
    if (!val) return '—';
    const d = new Date(val);
    if (isNaN(d)) return val;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'paid':            return 'success';
      case 'verified':        return 'info';
      case 'partially_paid':
      case 'pending_payment': return 'warning';
      case 'overdue':         return 'danger';
      case 'cancelled':       return 'danger';
      default:                return 'default';
    }
  };

  const getStatusLabel = (status) =>
    status ? status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '—';

  const isPayable = ['pending_payment', 'verified', 'submitted', 'pending', 'partially_paid'].includes(invoice.status);
  const isPaid = invoice.status === 'paid';

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={`Invoice: ${invoice.invoiceNumber}`}
      description="Billing transaction details for this purchase order"
      size="md"
      footer={
        <div className="flex flex-wrap justify-between items-center w-full gap-2">
          <Button variant="outline" size="sm" onClick={onClose} className="dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800">
            Close
          </Button>
          <div className="flex items-center gap-2">
            {/* Mark as Paid — shown only for payable statuses */}
            {isPayable && onMarkPaid && (
              <Button
                variant="primary"
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5"
                disabled={isMarkingPaid}
                onClick={() => onMarkPaid(invoice)}
              >
                <CheckCircle2 className="h-4 w-4" />
                {isMarkingPaid ? 'Processing...' : 'Mark as Paid'}
              </Button>
            )}
            {/* Paid indicator — shown when already paid */}
            {isPaid && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 rounded-lg text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
                <ShieldCheck className="h-4 w-4" />
                Paid{invoice.paymentDate ? ` · ${formatDateShort(invoice.paymentDate)}` : ''}
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
              onClick={() => alert('Downloading PDF Invoice...')}
            >
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5 text-slate-700 dark:text-slate-350 pb-8">

        {/* Banner — status + amount */}
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap justify-between items-center gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Status</span>
              <Badge variant={getStatusBadgeVariant(invoice.status)} className="capitalize">
                {getStatusLabel(invoice.status)}
              </Badge>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Issued: <span className="font-semibold text-slate-700 dark:text-slate-300">{formatDateShort(invoice.createdAt)}</span>
            </p>
            {isPaid && invoice.paymentDate && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                Paid on <span className="font-semibold ml-0.5">{formatDate(invoice.paymentDate)}</span>
              </p>
            )}
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-400 dark:text-slate-500 block uppercase tracking-wider font-semibold">Invoice Amount</span>
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono">
              {formatCurrency(invoice.amount)}
            </span>
          </div>
        </div>

        {/* References & parties */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* PO & procurement info */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 bg-white dark:bg-slate-900">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-200 flex items-center border-b border-slate-100 dark:border-slate-800 pb-2">
              <FileText className="h-4 w-4 mr-2 text-slate-400" />
              Order Reference
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Invoice Number:</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Purchase Order:</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{invoice.purchaseOrderNumber || '—'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Payment Due Date:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {formatDateShort(invoice.dueDate)}
                </span>
              </div>
            </div>
          </div>

          {/* Vendor info */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 bg-white dark:bg-slate-900">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-200 flex items-center border-b border-slate-100 dark:border-slate-800 pb-2">
              <Building2 className="h-4 w-4 mr-2 text-slate-400" />
              Vendor Details
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Vendor Name:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{invoice.vendorName || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Invoice Amount:</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(invoice.amount)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Payment status card */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-900 space-y-3">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-200 flex items-center border-b border-slate-100 dark:border-slate-800 pb-2">
            <CreditCard className="h-4 w-4 mr-2 text-slate-400" />
            Payment Status
          </h4>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Current Status:</span>
              <Badge variant={getStatusBadgeVariant(invoice.status)} className="capitalize">
                {getStatusLabel(invoice.status)}
              </Badge>
            </div>
            {isPaid && invoice.paymentDate && (
              <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400">
                <span>Payment Cleared On:</span>
                <span className="font-semibold flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {formatDate(invoice.paymentDate)}
                </span>
              </div>
            )}
            {!isPaid && (
              <div className="mt-2 p-2.5 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-lg text-amber-700 dark:text-amber-400 text-[11px]">
                {isPayable
                  ? '⚠ This invoice is pending payment. Use "Mark as Paid" to process payment and close the purchase order.'
                  : invoice.status === 'cancelled'
                  ? 'This invoice has been cancelled.'
                  : 'Invoice is being processed.'}
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        {invoice.notes && (
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-900 space-y-2">
            <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Invoice Notes</h4>
            <p className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed italic">
              {invoice.notes}
            </p>
          </div>
        )}

        {/* Activity log */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-900 space-y-3">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-200 flex items-center border-b border-slate-100 dark:border-slate-800 pb-2">
            <History className="h-4 w-4 mr-2 text-slate-400" />
            Audit Trail
          </h4>
          <div className="space-y-3 text-xs max-h-48 overflow-y-auto pr-1">
            {(invoice.activityLog || []).map((log) => (
              <div key={log.id} className="flex gap-2 items-start border-b border-slate-50 dark:border-slate-850 pb-2">
                <span className="text-[10px] text-slate-400 flex-shrink-0 font-mono mt-0.5">
                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-300">{log.action}:</span>{' '}
                  <span className="text-slate-500 dark:text-slate-450">{log.details}</span>
                </div>
              </div>
            ))}
            {(!invoice.activityLog || invoice.activityLog.length === 0) && (
              <p className="text-slate-400 dark:text-slate-600 italic text-[11px]">No activity recorded.</p>
            )}
          </div>
        </div>

      </div>
    </Drawer>
  );
}
