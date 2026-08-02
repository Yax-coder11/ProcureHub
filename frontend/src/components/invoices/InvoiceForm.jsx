import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Dialog } from '../ui/dialog';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import { Button } from '../ui/button';
import { invoiceService } from '../../services/invoiceService';

// Form validation schema
const invoiceFormSchema = z.object({
  purchaseOrderId: z.string().min(1, 'Purchase Order selection is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  amount: z.number({ coerce: true }).min(1, 'Amount must be greater than 0'),
  notes: z.string().optional(),
});

export function InvoiceForm({ isOpen, onClose, onSubmit, initialData }) {
  const [approvedPOs, setApprovedPOs] = React.useState([]);
  const [loadingPOs, setLoadingPOs] = React.useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setLoadingPOs(true);
      invoiceService.getApprovedPurchaseOrders()
        .then((pos) => setApprovedPOs(pos))
        .catch((err) => console.error('Failed to load approved POs:', err))
        .finally(() => setLoadingPOs(false));
    }
  }, [isOpen]);

  const purchaseOrderOptions = React.useMemo(() => {
    return approvedPOs.map((po) => {
      const amt = Number(po.total_amount || 0).toLocaleString('en-IN');
      const vendorName = po.vendor_name || 'Vendor';
      return {
        value: String(po.id),
        label: `${po.po_number} (${vendorName} - ₹${amt})`,
        amount: Number(po.total_amount || 0),
      };
    });
  }, [approvedPOs]);

  const defaultValues = React.useMemo(() => {
    if (initialData) {
      return {
        purchaseOrderId: String(initialData.rawId || initialData.purchaseOrderId || initialData.id),
        dueDate: initialData.dueDate,
        amount: initialData.amount,
        notes: initialData.notes || '',
      };
    }
    const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    return {
      purchaseOrderId: '',
      dueDate: futureDate,
      amount: 0,
      notes: '',
    };
  }, [initialData]);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues,
  });

  React.useEffect(() => {
    reset(defaultValues);
  }, [initialData, reset, defaultValues]);

  const handleFormSubmit = (data) => {
    onSubmit(data);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? `Edit Invoice - ${initialData.invoiceNumber}` : 'Create Invoice'}
      description="Submit billing details against an Approved Purchase Order"
      size="md"
      footer={
        <div className="flex justify-end gap-2 w-full">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleSubmit(handleFormSubmit)}>
            Submit Invoice
          </Button>
        </div>
      }
    >
      <form className="space-y-4 text-slate-700">
        <div>
          {loadingPOs ? (
            <div className="text-xs text-slate-500 py-2">Loading approved purchase orders...</div>
          ) : purchaseOrderOptions.length === 0 && !initialData ? (
            <div className="text-xs text-amber-600 bg-amber-50 p-2.5 rounded border border-amber-200">
              No Approved Purchase Orders available for invoicing. Purchase Orders must be Approved by a Manager before an invoice can be created.
            </div>
          ) : (
            <Select
              label="Associated Approved Purchase Order *"
              options={purchaseOrderOptions}
              placeholder="Select approved purchase order..."
              error={errors.purchaseOrderId?.message}
              {...register('purchaseOrderId')}
              onChange={(e) => {
                const val = e.target.value;
                setValue('purchaseOrderId', val);
                const selectedPo = purchaseOrderOptions.find((p) => p.value === val);
                if (selectedPo && selectedPo.amount) {
                  setValue('amount', selectedPo.amount);
                }
              }}
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Input
              label="Invoice Amount (INR) *"
              type="number"
              error={errors.amount?.message}
              {...register('amount', { valueAsNumber: true })}
            />
          </div>
          <div>
            <Input
              label="Payment Due Date *"
              type="date"
              error={errors.dueDate?.message}
              {...register('dueDate')}
            />
          </div>
        </div>

        <div>
          <Input
            label="Notes & Terms"
            placeholder="e.g. Bank wire transfer details or clearance terms..."
            error={errors.notes?.message}
            {...register('notes')}
          />
        </div>
      </form>
    </Dialog>
  );
}
