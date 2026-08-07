import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Dialog } from '../ui/dialog';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import { Button } from '../ui/button';
import { paymentService } from '../../services/paymentService';
import { getTodayDateString, isValidFutureOrTodayDate } from '../../utils/dateValidation';

const paymentFormSchema = z.object({
  invoiceId: z.string().min(1, 'Invoice selection is required'),
  amount: z.number({ coerce: true }).min(1, 'Payment amount must be greater than 0'),
  paymentDate: z.string()
    .min(1, 'Payment date is required')
    .refine(val => isValidFutureOrTodayDate(val), {
      message: 'Payment date cannot be in the past'
    }),
  paymentMethod: z.enum(['bank_transfer', 'cheque', 'upi', 'credit_card', 'cash', 'other']),
  transactionId: z.string().min(1, 'Transaction/Reference ID is required'),
  remarks: z.string().optional(),
});

export function PaymentForm({ isOpen, onClose, onSubmit, initialInvoice }) {
  const [eligibleInvoices, setEligibleInvoices] = React.useState([]);
  const [loadingInvoices, setLoadingInvoices] = React.useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setLoadingInvoices(true);
      paymentService.getEligibleInvoices()
        .then((invs) => setEligibleInvoices(invs))
        .catch((err) => console.error('Failed to load eligible invoices:', err))
        .finally(() => setLoadingInvoices(false));
    }
  }, [isOpen]);

  const invoiceOptions = React.useMemo(() => {
    return eligibleInvoices.map((inv) => {
      const invNum = inv.invoice_number || `INV-${inv.id}`;
      const amt = Number(inv.amount || 0).toLocaleString('en-IN');
      const vendorName = inv.vendor_name || 'Vendor';
      return {
        value: String(inv.id),
        label: `${invNum} (${vendorName} - ₹${amt}) [${inv.status.replace('_', ' ')}]`,
        amount: Number(inv.amount || 0),
      };
    });
  }, [eligibleInvoices]);

  const defaultValues = React.useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    if (initialInvoice) {
      return {
        invoiceId: String(initialInvoice.rawId || initialInvoice.id),
        amount: Number(initialInvoice.amount || 0),
        paymentDate: today,
        paymentMethod: 'bank_transfer',
        transactionId: '',
        remarks: '',
      };
    }
    return {
      invoiceId: '',
      amount: 0,
      paymentDate: today,
      paymentMethod: 'bank_transfer',
      transactionId: '',
      remarks: '',
    };
  }, [initialInvoice]);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(paymentFormSchema),
    defaultValues,
  });

  React.useEffect(() => {
    reset(defaultValues);
  }, [initialInvoice, reset, defaultValues]);

  const handleFormSubmit = (data) => {
    onSubmit(data);
  };

  const paymentMethodOptions = [
    { value: 'bank_transfer', label: 'Bank Transfer / NEFT / RTGS' },
    { value: 'cheque', label: 'Cheque' },
    { value: 'upi', label: 'UPI' },
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'cash', label: 'Cash' },
    { value: 'other', label: 'Other' },
  ];

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Record Payment"
      description="Record a clearance payment for a Verified Invoice"
      size="md"
      footer={
        <div className="flex justify-end gap-2 w-full">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleSubmit(handleFormSubmit)}>
            Confirm & Record Payment
          </Button>
        </div>
      }
    >
      <form className="space-y-4 text-slate-700">
        <div>
          {loadingInvoices ? (
            <div className="text-xs text-slate-500 py-2">Loading verified invoices...</div>
          ) : invoiceOptions.length === 0 && !initialInvoice ? (
            <div className="text-xs text-amber-600 bg-amber-50 p-2.5 rounded border border-amber-200">
              No Verified Invoices available for payment. Invoices must be Verified by a Procurement Officer before payment can be recorded.
            </div>
          ) : (
            <Select
              label="Associated Verified Invoice *"
              options={invoiceOptions}
              placeholder="Select verified invoice..."
              error={errors.invoiceId?.message}
              {...register('invoiceId')}
              onChange={(e) => {
                const val = e.target.value;
                setValue('invoiceId', val);
                const selectedInv = invoiceOptions.find((i) => i.value === val);
                if (selectedInv && selectedInv.amount) {
                  setValue('amount', selectedInv.amount);
                }
              }}
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Input
              label="Payment Amount (INR) *"
              type="number"
              error={errors.amount?.message}
              {...register('amount', { valueAsNumber: true })}
            />
          </div>
          <div>
            <Input
              label="Payment Date *"
              type="date"
              min={getTodayDateString()}
              error={errors.paymentDate?.message}
              {...register('paymentDate')}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Select
              label="Payment Method *"
              options={paymentMethodOptions}
              error={errors.paymentMethod?.message}
              {...register('paymentMethod')}
            />
          </div>
          <div>
            <Input
              label="Transaction / Reference ID *"
              placeholder="e.g. UTR12345678, CHQ-9920"
              error={errors.transactionId?.message}
              {...register('transactionId')}
            />
          </div>
        </div>

        <div>
          <Input
            label="Remarks & Clearance Notes"
            placeholder="e.g. Batch payment clearance for Q3 PO..."
            error={errors.remarks?.message}
            {...register('remarks')}
          />
        </div>
      </form>
    </Dialog>
  );
}
