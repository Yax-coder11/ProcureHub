export type InvoiceStatus =
  | 'draft'
  | 'submitted'
  | 'pending'
  | 'pending_payment'
  | 'verified'
  | 'partially_paid'
  | 'paid'
  | 'overdue'
  | 'cancelled';

export interface InvoiceActivity {
  id: string;
  timestamp: string;
  action: string;
  details: string;
}

export interface Invoice {
  id: string; // e.g. INV-2026-0001
  rawId?: number;
  invoiceNumber: string;
  purchaseOrderId: string;
  purchaseOrderNumber: string;
  vendorName?: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  status: InvoiceStatus;
  createdAt: string; // YYYY-MM-DD
  /** ISO datetime string when the invoice was paid */
  paymentDate?: string;
  notes?: string;
  activityLog: InvoiceActivity[];
}
