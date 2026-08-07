import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Quotation } from '../../types/quotation';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { getTodayDateString, isDateValidForSubmission } from '../../utils/dateValidation';

const quotationSchema = z.object({
  rfq: z.string().min(1, 'RFQ selection is required.'),
  unit_price: z.coerce.number().min(0.01, 'Unit price must be greater than 0.'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1.'),
  delivery_time: z.string().min(1, 'Delivery time is required.'),
  warranty: z.string().min(1, 'Warranty info is required.'),
  valid_until: z.string().min(1, 'Validity date is required.'),
  notes: z.string().optional(),
});

type QuotationFormValues = z.infer<typeof quotationSchema>;

interface QuotationFormProps {
  initialData?: any;
  onSubmit: (data: any) => void;
  isLoading?: boolean;
  onCancel: () => void;
  eligibleRfqs?: any[];
}

export function QuotationForm({
  initialData,
  onSubmit,
  isLoading,
  onCancel,
  eligibleRfqs = [],
}: QuotationFormProps) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);

  // Map incoming mapped Quotation data to backend form structure
  const defaultValues = React.useMemo(() => {
    if (initialData) {
      return {
        rfq: String(initialData.rfqRawId || initialData.rfq || ''),
        unit_price: initialData.unitPrice ?? 0,
        quantity: initialData.quantity ?? 1,
        delivery_time: initialData.deliveryTime ?? '',
        warranty: initialData.warranty ?? '',
        valid_until: initialData.validityDate ?? '',
        notes: initialData.notes ?? '',
      };
    }
    return {
      rfq: '',
      unit_price: 0,
      quantity: 1,
      delivery_time: '5 business days',
      warranty: '1 year standard warranty',
      valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      notes: '',
    };
  }, [initialData]);

  const schema = React.useMemo(() => {
    return z.object({
      rfq: z.string().min(1, 'RFQ selection is required.'),
      unit_price: z.coerce.number().min(0.01, 'Unit price must be greater than 0.'),
      quantity: z.coerce.number().min(1, 'Quantity must be at least 1.'),
      delivery_time: z.string().min(1, 'Delivery time is required.'),
      warranty: z.string().min(1, 'Warranty info is required.'),
      valid_until: z.string()
        .min(1, 'Validity date is required.')
        .refine(val => isDateValidForSubmission(val, initialData?.validityDate || initialData?.valid_until), {
          message: 'Validity date cannot be in the past.'
        }),
      notes: z.string().optional(),
    });
  }, [initialData]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<QuotationFormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues,
  });

  const unitPrice = watch('unit_price') || 0;
  const quantity = watch('quantity') || 1;
  const totalPrice = unitPrice * quantity;

  const handleFormSubmit = (values: QuotationFormValues) => {
    onSubmit({
      ...values,
      pdf_attachment: selectedFile,
    });
  };

  return (
    <form onSubmit={handleSubmit((values: any) => handleFormSubmit(values))} className="space-y-4 p-1">
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wide">
          Select RFQ *
        </label>
        <select
          className="form-select w-full border-slate-200 rounded-lg text-sm"
          {...register('rfq')}
          disabled={!!initialData}
        >
          <option value="">-- Choose an RFQ --</option>
          {initialData ? (
            <option value={defaultValues.rfq}>
              {initialData.rfqId} - {initialData.customerName}
            </option>
          ) : (
            eligibleRfqs.map((rfq) => (
              <option key={rfq.id} value={rfq.id}>
                {rfq.rfq_number} - {rfq.title} (Due: {rfq.deadline})
              </option>
            ))
          )}
        </select>
        {errors.rfq && <p className="text-xs text-rose-600 mt-1">{errors.rfq.message}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wide">
            Unit Price (₹) *
          </label>
          <Input
            type="number"
            step="0.01"
            className="border-slate-200 rounded-lg text-sm"
            placeholder="0.00"
            {...register('unit_price')}
          />
          {errors.unit_price && <p className="text-xs text-rose-600 mt-1">{errors.unit_price.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wide">
            Quantity *
          </label>
          <Input
            type="number"
            className="border-slate-200 rounded-lg text-sm"
            placeholder="1"
            {...register('quantity')}
          />
          {errors.quantity && <p className="text-xs text-rose-600 mt-1">{errors.quantity.message}</p>}
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex justify-between align-items-center">
        <span className="text-xs font-bold text-slate-650">Auto Calculated Total:</span>
        <strong className="text-sm font-extrabold text-brand-700 font-mono">
          ₹{totalPrice.toLocaleString('en-IN')}
        </strong>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wide">
            Delivery Time *
          </label>
          <Input
            type="text"
            className="border-slate-200 rounded-lg text-sm"
            placeholder="e.g. 5 business days"
            {...register('delivery_time')}
          />
          {errors.delivery_time && <p className="text-xs text-rose-600 mt-1">{errors.delivery_time.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wide">
            Warranty *
          </label>
          <Input
            type="text"
            className="border-slate-200 rounded-lg text-sm"
            placeholder="e.g. 1 year standard"
            {...register('warranty')}
          />
          {errors.warranty && <p className="text-xs text-rose-600 mt-1">{errors.warranty.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wide">
            Valid Until *
          </label>
          <Input
            type="date"
            min={getTodayDateString()}
            className="border-slate-200 rounded-lg text-sm"
            {...register('valid_until')}
          />
          {errors.valid_until && <p className="text-xs text-rose-600 mt-1">{errors.valid_until.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wide">
            PDF Attachment (Optional)
          </label>
          <input
            type="file"
            ref={fileInputRef}
            accept=".pdf"
            className="form-control text-xs"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                setSelectedFile(e.target.files[0]);
              }
            }}
          />
          {initialData?.pdfAttachmentUrl && (
            <p className="text-[11px] text-slate-450 mt-1">
              Current Attachment:{' '}
              <a href={initialData.pdfAttachmentUrl} target="_blank" rel="noreferrer" className="text-brand-600 underline">
                View PDF
              </a>
            </p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wide">
          Remarks / Special Notes
        </label>
        <textarea
          rows={3}
          className="form-control border-slate-200 rounded-lg text-sm w-full"
          placeholder="Enter payment terms, shipping conditions, or standard comments..."
          {...register('notes')}
        />
      </div>

      <div className="flex justify-end gap-2.5 pt-3 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Saving...' : initialData ? 'Update Quotation' : 'Submit Quotation'}
        </Button>
      </div>
    </form>
  );
}
