export interface Payment {
  id: string;
  rawId?: number;
  paymentNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  invoiceTotal?: number;
  vendorName: string;
  poNumber: string;
  amount: number;
  paymentDate: string;
  paymentMethod: 'bank_transfer' | 'cheque' | 'upi' | 'credit_card' | 'cash' | 'other';
  transactionId: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  remarks?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt?: string;
}
