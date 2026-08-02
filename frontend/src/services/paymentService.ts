import apiClient from '../api/apiClient';
import { Payment } from '../types/payment';

function mapBackendPayment(p: any): Payment {
  const isNumericId = typeof p.id === 'number' || (typeof p.id === 'string' && !p.id.startsWith('PAY-'));
  const formattedId = isNumericId ? `PAY-2026-${String(p.id).padStart(4, '0')}` : p.id;
  const paymentNumber = p.payment_number || formattedId;

  return {
    id: formattedId,
    rawId: p.id,
    paymentNumber: paymentNumber,
    invoiceId: p.invoice ? String(p.invoice) : '',
    invoiceNumber: p.invoice_number || (p.invoice ? `INV-${p.invoice}` : ''),
    invoiceTotal: Number(p.invoice_total || 0),
    vendorName: p.vendor_name || 'Vendor',
    poNumber: p.po_number || '',
    amount: Number(p.amount || 0),
    paymentDate: p.payment_date || (p.created_at ? p.created_at.split('T')[0] : ''),
    paymentMethod: p.payment_method || 'bank_transfer',
    transactionId: p.transaction_id || '',
    status: p.status || 'completed',
    remarks: p.remarks || '',
    createdBy: p.created_by || '',
    createdAt: p.created_at ? p.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
    updatedAt: p.updated_at,
  };
}

export const paymentService = {
  async getPayments(params: {
    search?: string;
    status?: string;
    payment_method?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ rows: Payment[]; total: number }> {
    try {
      const queryParams: any = {
        page: params.page ?? 1,
        page_size: params.pageSize ?? 10,
      };
      if (params.search) queryParams.search = params.search;
      if (params.status && params.status !== 'all') queryParams.status = params.status;
      if (params.payment_method && params.payment_method !== 'all') queryParams.payment_method = params.payment_method;

      const response = await apiClient.get('/dashboard/payments/', { params: queryParams });
      const rawList = response.data.results || response.data || [];
      const mapped = rawList.map(mapBackendPayment);
      return {
        rows: mapped,
        total: response.data.count || mapped.length,
      };
    } catch (err) {
      console.error('API payment list failed:', err);
      return { rows: [], total: 0 };
    }
  },

  async getPaymentById(id: string | number): Promise<Payment | undefined> {
    try {
      let targetId = id;
      if (typeof id === 'string' && id.startsWith('PAY-2026-')) {
        targetId = id.replace('PAY-2026-', '').replace(/^0+/, '');
      } else if (typeof id === 'string' && id.startsWith('PAY-')) {
        targetId = id.replace('PAY-', '').replace(/^0+/, '');
      }
      const response = await apiClient.get(`/dashboard/payments/${targetId}/`);
      return mapBackendPayment(response.data);
    } catch (err) {
      console.error('API getPaymentById failed:', err);
      return undefined;
    }
  },

  async createPayment(data: any): Promise<Payment> {
    let invId = data.invoiceId || data.invoice;
    if (typeof invId === 'string' && invId.startsWith('INV-2026-')) {
      invId = parseInt(invId.replace('INV-2026-', ''));
    } else if (typeof invId === 'string' && invId.startsWith('INV-')) {
      invId = parseInt(invId.replace('INV-', ''));
    }

    const payload: any = {
      invoice: invId,
      amount: data.amount,
      payment_date: data.paymentDate || data.payment_date,
      payment_method: data.paymentMethod || data.payment_method || 'bank_transfer',
      transaction_id: data.transactionId || data.transaction_id || '',
      remarks: data.remarks || '',
    };

    const response = await apiClient.post('/dashboard/payments/', payload);
    return mapBackendPayment(response.data);
  },

  async deletePayment(id: string | number): Promise<boolean> {
    try {
      let targetId = id;
      if (typeof id === 'string' && id.startsWith('PAY-2026-')) {
        targetId = id.replace('PAY-2026-', '').replace(/^0+/, '');
      } else if (typeof id === 'string' && id.startsWith('PAY-')) {
        targetId = id.replace('PAY-', '').replace(/^0+/, '');
      }
      await apiClient.delete(`/dashboard/payments/${targetId}/`);
      return true;
    } catch (err) {
      console.error('API deletePayment failed:', err);
      return false;
    }
  },

  async getStats(): Promise<{
    totalPayments: number;
    totalAmountPaid: number;
    completedCount: number;
    partiallyPaidInvoicesCount: number;
    paidInvoicesCount: number;
  }> {
    try {
      const response = await apiClient.get('/dashboard/payments/stats/');
      return response.data;
    } catch (err) {
      console.error('API getPaymentStats failed:', err);
      return { totalPayments: 0, totalAmountPaid: 0, completedCount: 0, partiallyPaidInvoicesCount: 0, paidInvoicesCount: 0 };
    }
  },

  async getEligibleInvoices(): Promise<any[]> {
    try {
      const resVerified = await apiClient.get('/dashboard/invoices/', { params: { status: 'verified', page_size: 100 } });
      const resPartial = await apiClient.get('/dashboard/invoices/', { params: { status: 'partially_paid', page_size: 100 } });

      const verifiedList = resVerified.data.results || resVerified.data || [];
      const partialList = resPartial.data.results || resPartial.data || [];

      const map = new Map();
      [...verifiedList, ...partialList].forEach((item) => map.set(item.id, item));
      return Array.from(map.values());
    } catch (err) {
      console.error('API getEligibleInvoices failed:', err);
      return [];
    }
  }
};
