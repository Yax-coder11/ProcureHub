import { Invoice } from '../types/invoice';
import apiClient from '../api/apiClient';

function mapBackendInvoice(inv: any): Invoice {
  const isNumericId = typeof inv.id === 'number' || (typeof inv.id === 'string' && !inv.id.startsWith('INV-'));
  const formattedId = isNumericId ? `INV-2026-${String(inv.id).padStart(4, '0')}` : inv.id;
  const invoiceNumber = inv.invoice_number || formattedId;

  return {
    id: formattedId,
    rawId: inv.id,
    invoiceNumber: invoiceNumber,
    purchaseOrderId: inv.purchase_order ? String(inv.purchase_order) : '',
    purchaseOrderNumber: inv.purchase_order_number || (inv.purchase_order ? `PO-${inv.purchase_order}` : ''),
    vendorName: inv.vendor_name || '',
    amount: Number(inv.amount || 0),
    dueDate: inv.due_date || (inv.created_at ? inv.created_at.split('T')[0] : ''),
    status: inv.status || 'pending',
    createdAt: inv.created_at ? inv.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
    paymentDate: inv.payment_date ? (inv.payment_date.includes('T') ? inv.payment_date : inv.payment_date) : undefined,
    notes: inv.notes || '',
    activityLog: [
      { id: '1', timestamp: inv.created_at || new Date().toISOString(), action: 'Create', details: `Invoice ${invoiceNumber} generated against PO.` },
      ...(inv.payment_date ? [{ id: '2', timestamp: inv.payment_date, action: 'Payment', details: `Invoice marked as Paid on ${inv.payment_date.split('T')[0]}.` }] : []),
    ]
  } as any;
}

export const invoiceService = {
  async getInvoices(params: {
    search?: string;
    status?: string;
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<{ rows: Invoice[]; total: number }> {
    try {
      const queryParams: any = {
        page: params.page ?? 1,
        page_size: params.pageSize ?? 10,
      };
      if (params.search) queryParams.search = params.search;
      if (params.status && params.status !== 'all') queryParams.status = params.status;

      const response = await apiClient.get('/dashboard/invoices/', { params: queryParams });
      const rawList = response.data.results || response.data || [];
      const mapped = rawList.map(mapBackendInvoice);
      return {
        rows: mapped,
        total: response.data.count || mapped.length,
      };
    } catch (err) {
      console.error('API invoice list failed:', err);
      return { rows: [], total: 0 };
    }
  },

  async getInvoiceById(id: string | number): Promise<Invoice | undefined> {
    try {
      let targetId = id;
      if (typeof id === 'string' && id.startsWith('INV-2026-')) {
        targetId = id.replace('INV-2026-', '').replace(/^0+/, '');
      } else if (typeof id === 'string' && id.startsWith('INV-')) {
        targetId = id.replace('INV-', '').replace(/^0+/, '');
      }
      const response = await apiClient.get(`/dashboard/invoices/${targetId}/`);
      return mapBackendInvoice(response.data);
    } catch (err) {
      console.error('API getInvoiceById failed:', err);
      return undefined;
    }
  },

  async createInvoice(data: any): Promise<Invoice> {
    let poId = data.purchaseOrder || data.purchase_order || data.purchaseOrderId;
    if (typeof poId === 'string' && poId.startsWith('PO-2026-')) {
      poId = parseInt(poId.replace('PO-2026-', ''));
    } else if (typeof poId === 'string' && poId.startsWith('PO-')) {
      poId = parseInt(poId.replace('PO-', ''));
    }

    const payload: any = {
      purchase_order: poId,
      amount: data.amount,
      due_date: data.dueDate || data.due_date,
      notes: data.notes || '',
    };

    const response = await apiClient.post('/dashboard/invoices/', payload);
    return mapBackendInvoice(response.data);
  },

  async verifyInvoice(id: string | number): Promise<Invoice> {
    let targetId = id;
    if (typeof id === 'string' && id.startsWith('INV-2026-')) {
      targetId = id.replace('INV-2026-', '').replace(/^0+/, '');
    } else if (typeof id === 'string' && id.startsWith('INV-')) {
      targetId = id.replace('INV-', '').replace(/^0+/, '');
    }
    const response = await apiClient.post(`/dashboard/invoices/${targetId}/verify/`);
    return mapBackendInvoice(response.data.invoice || response.data);
  },

  async payInvoice(id: string | number, opts?: { paymentMethod?: string; transactionId?: string; remarks?: string }): Promise<Invoice> {
    let targetId = id;
    if (typeof id === 'string' && id.startsWith('INV-2026-')) {
      targetId = id.replace('INV-2026-', '').replace(/^0+/, '');
    } else if (typeof id === 'string' && id.startsWith('INV-')) {
      targetId = id.replace('INV-', '').replace(/^0+/, '');
    }
    const payload: any = {};
    if (opts?.paymentMethod) payload.payment_method = opts.paymentMethod;
    if (opts?.transactionId) payload.transaction_id = opts.transactionId;
    if (opts?.remarks) payload.remarks = opts.remarks;
    const response = await apiClient.post(`/dashboard/invoices/${targetId}/pay/`, payload);
    return mapBackendInvoice(response.data.invoice || response.data);
  },

  async updateInvoice(id: string | number, updates: Partial<Invoice>): Promise<Invoice> {
    let targetId = id;
    if (typeof id === 'string' && id.startsWith('INV-2026-')) {
      targetId = id.replace('INV-2026-', '').replace(/^0+/, '');
    } else if (typeof id === 'string' && id.startsWith('INV-')) {
      targetId = id.replace('INV-', '').replace(/^0+/, '');
    }
    const response = await apiClient.patch(`/dashboard/invoices/${targetId}/`, updates);
    return mapBackendInvoice(response.data);
  },

  async deleteInvoice(id: string | number): Promise<boolean> {
    try {
      let targetId = id;
      if (typeof id === 'string' && id.startsWith('INV-2026-')) {
        targetId = id.replace('INV-2026-', '').replace(/^0+/, '');
      } else if (typeof id === 'string' && id.startsWith('INV-')) {
        targetId = id.replace('INV-', '').replace(/^0+/, '');
      }
      await apiClient.delete(`/dashboard/invoices/${targetId}/`);
      return true;
    } catch (err) {
      console.error('API deleteInvoice failed:', err);
      return false;
    }
  },

  async getStats(): Promise<{
    totalCount: number;
    pendingCount: number;
    verifiedCount: number;
    paidCount: number;
    totalAmount: number;
  }> {
    try {
      const response = await apiClient.get('/dashboard/invoices/stats/');
      return response.data;
    } catch (err) {
      console.error('API getStats failed:', err);
      return { totalCount: 0, pendingCount: 0, verifiedCount: 0, paidCount: 0, totalAmount: 0 };
    }
  },

  async getApprovedPurchaseOrders(): Promise<any[]> {
    try {
      const response = await apiClient.get('/dashboard/invoices/eligible-pos/');
      return response.data.results || response.data || [];
    } catch (err) {
      console.error('API getApprovedPurchaseOrders failed:', err);
      return [];
    }
  }
};
