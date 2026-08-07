import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Dialog } from '../ui/dialog';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { invoiceService } from '../../services/invoiceService';
import { getTodayDateString, isDateValidForSubmission } from '../../utils/dateValidation';
import { FileText, Building2, UserCheck, ShieldCheck, CheckCircle2, Paperclip } from 'lucide-react';

const invoiceFormSchema = z.object({
  purchaseOrderId: z.string().min(1, 'Purchase Order selection is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  amount: z.number({ coerce: true }).min(1, 'Amount must be greater than 0'),
  notes: z.string().optional(),
});

export function InvoiceForm({ isOpen, onClose, onSubmit, initialData, selectedPoId }) {
  const [eligiblePOs, setEligiblePOs] = React.useState([]);
  const [loadingPOs, setLoadingPOs] = React.useState(false);
  const [selectedPO, setSelectedPO] = React.useState(null);

  React.useEffect(() => {
    if (isOpen) {
      setLoadingPOs(true);
      invoiceService.getApprovedPurchaseOrders()
        .then((pos) => {
          setEligiblePOs(pos);
          if (selectedPoId) {
            const match = pos.find((p) => String(p.id) === String(selectedPoId) || p.po_number === selectedPoId);
            if (match) setSelectedPO(match);
          }
        })
        .catch((err) => console.error('Failed to load eligible POs:', err))
        .finally(() => setLoadingPOs(false));
    }
  }, [isOpen, selectedPoId]);

  const purchaseOrderOptions = React.useMemo(() => {
    return eligiblePOs.map((po) => {
      const amt = Number(po.total_amount || 0).toLocaleString('en-IN');
      const vendorName = po.vendor_name || 'Vendor';
      return {
        value: String(po.id),
        label: `${po.po_number} - ${po.rfq_title || 'Procurement Order'} (₹${amt})`,
        poData: po,
      };
    });
  }, [eligiblePOs]);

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
    const initialPoId = selectedPoId ? String(selectedPoId) : (purchaseOrderOptions[0]?.value || '');
    return {
      purchaseOrderId: initialPoId,
      dueDate: futureDate,
      amount: selectedPO ? Number(selectedPO.total_amount || 0) : 0,
      notes: '',
    };
  }, [initialData, selectedPoId, selectedPO, purchaseOrderOptions]);

  const schema = React.useMemo(() => {
    return z.object({
      purchaseOrderId: z.string().min(1, 'Purchase Order selection is required'),
      dueDate: z.string()
        .min(1, 'Due date is required')
        .refine(val => isDateValidForSubmission(val, initialData?.dueDate || initialData?.due_date), {
          message: 'Due date cannot be in the past'
        }),
      amount: z.number({ coerce: true }).min(1, 'Amount must be greater than 0'),
      notes: z.string().optional(),
    });
  }, [initialData]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const currentPoId = watch('purchaseOrderId');

  React.useEffect(() => {
    if (currentPoId) {
      const poObj = eligiblePOs.find((p) => String(p.id) === String(currentPoId));
      if (poObj) {
        setSelectedPO(poObj);
        setValue('amount', Number(poObj.total_amount || 0));
      }
    }
  }, [currentPoId, eligiblePOs, setValue]);

  React.useEffect(() => {
    reset(defaultValues);
  }, [initialData, reset, defaultValues]);

  const handleFormSubmit = (data) => {
    onSubmit({
      ...data,
      amount: selectedPO ? Number(selectedPO.total_amount || 0) : data.amount,
    });
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(val || 0);
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? `Review Invoice - ${initialData.invoiceNumber}` : 'Generate & Submit Invoice'}
      description="Database-driven invoice auto-populated from accepted & delivered Purchase Order."
      size="lg"
      footer={
        <div className="flex justify-between items-center w-full">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={!selectedPO && !initialData}
            onClick={handleSubmit(handleFormSubmit)}
            className="bg-brand-600 hover:bg-brand-700 font-semibold gap-1.5"
          >
            <CheckCircle2 className="h-4 w-4" />
            Submit Invoice for Verification
          </Button>
        </div>
      }
    >
      <form className="space-y-5 text-slate-700">
        
        {/* PO Selector */}
        {!initialData && (
          <div>
            {loadingPOs ? (
              <div className="text-xs text-slate-500 py-2">Loading eligible purchase orders...</div>
            ) : purchaseOrderOptions.length === 0 ? (
              <div className="text-xs text-amber-700 bg-amber-50 p-3 rounded-lg border border-amber-200">
                <strong>No Eligible Purchase Orders:</strong> Invoices can only be generated for Purchase Orders that are <strong>Approved by Manager</strong>, <strong>Accepted by Vendor</strong>, and <strong>Delivered</strong> without existing active invoices.
              </div>
            ) : (
              <Select
                label="Select Eligible Purchase Order *"
                options={purchaseOrderOptions}
                placeholder="Choose PO..."
                error={errors.purchaseOrderId?.message}
                {...register('purchaseOrderId')}
                onChange={(e) => {
                  const val = e.target.value;
                  setValue('purchaseOrderId', val);
                  const selected = eligiblePOs.find((p) => String(p.id) === val);
                  if (selected) {
                    setSelectedPO(selected);
                    setValue('amount', Number(selected.total_amount || 0));
                  }
                }}
              />
            )}
          </div>
        )}

        {/* Read-Only Auto-Populated Breakdown Card */}
        {selectedPO && (
          <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            
            <div className="flex flex-wrap justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800 gap-2">
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Auto-Generated Invoice Preview</span>
                <span className="text-lg font-bold text-slate-900 dark:text-slate-100 font-mono">
                  INV-2026-(Auto)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="success" className="text-xs px-2.5 py-0.5">PO Accepted</Badge>
                <Badge variant="success" className="text-xs px-2.5 py-0.5">Delivered</Badge>
              </div>
            </div>

            {/* Read-Only Fields Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              
              {/* Purchase Order & Officer Details */}
              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 border-b pb-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-brand-500" />
                  Order & Procurement Details
                </h4>
                <div className="flex justify-between">
                  <span className="text-slate-500">PO Number:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{selectedPO.po_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">RFQ Title:</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{selectedPO.rfq_title || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Procurement Officer:</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{selectedPO.created_by_username || 'Officer'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Company:</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">ProcureHub Enterprise HQ</span>
                </div>
              </div>

              {/* Vendor & Invoice Date Details */}
              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 border-b pb-1.5">
                  <Building2 className="h-3.5 w-3.5 text-brand-500" />
                  Vendor & Billing Summary
                </h4>
                <div className="flex justify-between">
                  <span className="text-slate-500">Vendor Name:</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{selectedPO.vendor_name || 'Vendor'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice Date:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{todayStr}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Terms:</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">Net 30 Days</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t">
                  <span className="text-slate-500 font-semibold">Total Invoice Amount:</span>
                  <span className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(selectedPO.total_amount)}
                  </span>
                </div>
              </div>

            </div>

            {/* Read-Only Line Item Details Table */}
            <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">Itemized Breakdown (Read-Only)</h4>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b text-slate-400 uppercase font-semibold">
                    <th className="pb-1">Item Description</th>
                    <th className="pb-1 text-center">Qty</th>
                    <th className="pb-1 text-right">Unit Price</th>
                    <th className="pb-1 text-right">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  <tr>
                    <td className="py-2 font-medium">{selectedPO.rfq_title || 'Procured Line Item'}</td>
                    <td className="py-2 text-center">1</td>
                    <td className="py-2 text-right font-mono">{formatCurrency(selectedPO.total_amount)}</td>
                    <td className="py-2 text-right font-mono font-bold">{formatCurrency(selectedPO.total_amount)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

          </div>
        )}

        {/* Optional Editable Fields */}
        <div className="space-y-4 pt-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Input
                label="Payment Due Date *"
                type="date"
                min={getTodayDateString()}
                error={errors.dueDate?.message}
                {...register('dueDate')}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Optional Attachment (PDF / Receipt)
              </label>
              <div className="flex items-center gap-2 border border-slate-200 dark:border-slate-800 rounded-lg p-2 bg-slate-50 dark:bg-slate-900 text-xs">
                <Paperclip className="h-4 w-4 text-slate-400" />
                <input type="file" accept=".pdf,.doc,.docx,.png,.jpg" className="text-xs text-slate-600 dark:text-slate-400" />
              </div>
            </div>
          </div>

          <div>
            <Input
              label="Optional Vendor Remarks / Wire Instructions"
              placeholder="e.g. Bank Account UTR / Wire transfer clearance remarks..."
              error={errors.notes?.message}
              {...register('notes')}
            />
          </div>
        </div>

      </form>
    </Dialog>
  );
}
