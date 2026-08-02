import * as React from 'react';
import { Drawer } from '../ui/drawer';
import { Badge } from '../ui/badge';

export function PaymentDrawer({ isOpen, onClose, payment }) {
  if (!payment) return null;

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'completed': return 'success';
      case 'pending': return 'warning';
      default: return 'danger';
    }
  };

  const formatMethodLabel = (method) => {
    switch (method) {
      case 'bank_transfer': return 'Bank Transfer / NEFT / RTGS';
      case 'cheque': return 'Cheque';
      case 'upi': return 'UPI';
      case 'credit_card': return 'Credit Card';
      case 'cash': return 'Cash';
      default: return 'Other';
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={`Payment ${payment.paymentNumber}`}
      description="Transaction details & clearance record"
      size="md"
    >
      <div className="space-y-6 text-xs text-slate-700">
        {/* Top Summary Box */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-slate-400 font-medium">Cleared Amount</p>
            <p className="text-2xl font-bold text-emerald-600 font-mono mt-0.5">
              {formatCurrency(payment.amount)}
            </p>
          </div>
          <Badge variant={getStatusBadgeVariant(payment.status)} className="capitalize text-xs px-3 py-1">
            {payment.status}
          </Badge>
        </div>

        {/* Detailed Metadata Grid */}
        <div className="grid grid-cols-2 gap-4 bg-white border border-slate-200 rounded-xl p-4">
          <div>
            <span className="text-slate-400 font-medium">Vendor Name</span>
            <p className="font-semibold text-slate-800 text-sm mt-0.5">{payment.vendorName}</p>
          </div>
          <div>
            <span className="text-slate-400 font-medium">Payment Date</span>
            <p className="font-medium text-slate-700 mt-0.5">{payment.paymentDate}</p>
          </div>

          <div>
            <span className="text-slate-400 font-medium">Linked Invoice</span>
            <p className="font-mono font-semibold text-brand-600 mt-0.5">{payment.invoiceNumber}</p>
          </div>
          <div>
            <span className="text-slate-400 font-medium">Invoice Total</span>
            <p className="font-mono text-slate-700 mt-0.5">{formatCurrency(payment.invoiceTotal)}</p>
          </div>

          <div>
            <span className="text-slate-400 font-medium">Payment Method</span>
            <p className="font-semibold text-slate-800 mt-0.5">{formatMethodLabel(payment.paymentMethod)}</p>
          </div>
          <div>
            <span className="text-slate-400 font-medium">Transaction / UTR ID</span>
            <p className="font-mono font-semibold text-slate-800 mt-0.5">{payment.transactionId || '—'}</p>
          </div>
        </div>

        {/* Remarks Section */}
        {payment.remarks && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
            <span className="text-slate-400 font-medium block">Remarks & Notes</span>
            <p className="text-slate-700 text-xs leading-relaxed">{payment.remarks}</p>
          </div>
        )}
      </div>
    </Drawer>
  );
}
