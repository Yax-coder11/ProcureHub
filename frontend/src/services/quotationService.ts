import apiClient from '../api/apiClient';
import { Quotation } from '../types/quotation';

// Map database object into frontend type structure
function mapBackendToQuotation(q: any): Quotation {
  return {
    id: q.id ? `QT-${String(q.id).padStart(4, '0')}` : '',
    rawId: q.id,
    rfqId: q.rfq_number || '',
    rfqRawId: q.rfq,
    customerName: q.rfq_title || 'ProcureHub Procurement',
    unitPrice: Number(q.unit_price || 0),
    quantity: Number(q.quantity || 1),
    grandTotal: Number(q.total_price || 0),
    deliveryTime: q.delivery_time || '',
    warranty: q.warranty || '',
    validityDate: q.valid_until || '',
    pdfAttachmentUrl: q.pdf_attachment || '',
    notes: q.notes || '',
    status: q.status || 'draft',
    submittedDate: q.submitted_at ? q.submitted_at.split('T')[0] : '',
    lineItems: [
      {
        id: '1',
        productName: q.rfq_title || 'Procurement Item',
        quantity: Number(q.quantity || 1),
        unitPrice: Number(q.unit_price || 0),
        discount: 0,
        tax: 0,
        total: Number(q.total_price || 0),
      },
    ],
    subtotal: Number(q.total_price || 0),
    discountTotal: 0,
    taxTotal: 0,
  } as any;
}

export const quotationService = {
  getStats: async () => {
    const response = await apiClient.get('/dashboard/quotations/stats/');
    return response.data;
  },

  getQuotations: async (params: {
    search?: string;
    status?: string;
    rfq?: string;
    customer?: string;
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) => {
    const queryParams: any = {
      page: params.page ?? 1,
      page_size: params.pageSize ?? 5,
    };
    if (params.search) queryParams.search = params.search;
    if (params.status && params.status !== 'all') queryParams.status = params.status;

    // Sorting field mapper
    let sortBy = params.sortBy || 'created_at';
    if (sortBy === 'validityDate') sortBy = 'valid_until';
    if (sortBy === 'grandTotal') sortBy = 'total_price';
    if (sortBy === 'submittedDate') sortBy = 'submitted_at';
    if (sortBy === 'rfqId') sortBy = 'rfq__rfq_number';
    if (sortBy === 'id') sortBy = 'id';

    queryParams.sort_by = (params.sortOrder === 'desc' ? '-' : '') + sortBy;

    const response = await apiClient.get('/dashboard/quotations/', { params: queryParams });
    return {
      results: (response.data.results || []).map(mapBackendToQuotation),
      count: response.data.count || 0,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 5,
      pages: Math.max(1, Math.ceil((response.data.count || 0) / (params.pageSize ?? 5))),
    };
  },

  getQuotationById: async (id: string | number): Promise<Quotation | null> => {
    // If it's a code (e.g. QT-0002), parse the numeric ID
    let numericId = id;
    if (typeof id === 'string' && id.startsWith('QT-')) {
      numericId = parseInt(id.replace('QT-', ''));
    }
    const response = await apiClient.get(`/dashboard/quotations/${numericId}/`);
    return mapBackendToQuotation(response.data);
  },

  createQuotation: async (data: any): Promise<Quotation> => {
    const formData = new FormData();
    formData.append('rfq', data.rfq);
    formData.append('unit_price', String(data.unit_price));
    formData.append('quantity', String(data.quantity));
    formData.append('delivery_time', data.delivery_time);
    formData.append('warranty', data.warranty);
    formData.append('valid_until', data.valid_until);
    if (data.notes) formData.append('notes', data.notes);
    formData.append('status', data.status || (data.isSubmit !== false ? 'submitted' : 'draft'));

    if (data.pdf_attachment instanceof File) {
      formData.append('pdf_attachment', data.pdf_attachment);
    }

    const response = await apiClient.post('/dashboard/quotations/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return mapBackendToQuotation(response.data);
  },

  updateQuotation: async (id: string | number, data: any): Promise<Quotation> => {
    let numericId = id;
    if (typeof id === 'string' && id.startsWith('QT-')) {
      numericId = parseInt(id.replace('QT-', ''));
    }

    const formData = new FormData();
    if (data.unit_price !== undefined) formData.append('unit_price', String(data.unit_price));
    if (data.quantity !== undefined) formData.append('quantity', String(data.quantity));
    if (data.delivery_time !== undefined) formData.append('delivery_time', data.delivery_time);
    if (data.warranty !== undefined) formData.append('warranty', data.warranty);
    if (data.valid_until !== undefined) formData.append('valid_until', data.valid_until);
    if (data.notes !== undefined) formData.append('notes', data.notes);
    
    if (data.isSubmit) {
      formData.append('status', 'submitted');
    } else if (data.status) {
      formData.append('status', data.status);
    }

    if (data.pdf_attachment instanceof File) {
      formData.append('pdf_attachment', data.pdf_attachment);
    }

    const response = await apiClient.patch(`/dashboard/quotations/${numericId}/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return mapBackendToQuotation(response.data);
  },

  deleteQuotation: async (id: string | number): Promise<boolean> => {
    let numericId = id;
    if (typeof id === 'string' && id.startsWith('QT-')) {
      numericId = parseInt(id.replace('QT-', ''));
    }
    await apiClient.delete(`/dashboard/quotations/${numericId}/`);
    return true;
  },

  duplicateQuotation: async (id: string | number): Promise<Quotation> => {
    const original = await quotationService.getQuotationById(id);
    if (!original) throw new Error('Quotation not found');

    const rawRfqId = (original as any).rfqRawId;
    const response = await apiClient.post('/dashboard/quotations/', {
      rfq: rawRfqId,
      unit_price: original.unitPrice,
      quantity: original.quantity,
      delivery_time: (original as any).deliveryTime,
      warranty: (original as any).warranty,
      valid_until: original.validityDate,
      notes: `${original.notes || ''} (Copy)`,
      status: 'draft',
    });
    return mapBackendToQuotation(response.data);
  },

  submitQuotation: async (id: string | number): Promise<Quotation> => {
    return quotationService.updateQuotation(id, { isSubmit: true });
  },

  selectWinner: async (id: string | number): Promise<any> => {
    let numericId = id;
    if (typeof id === 'string' && id.startsWith('QT-')) {
      numericId = parseInt(id.replace('QT-', ''));
    }
    const response = await apiClient.post(`/dashboard/quotations/${numericId}/select-winner/`);
    return response.data;
  },

  exportToCSV: (quotes: Quotation[]) => {
    const headers = ['Quotation ID', 'RFQ ID', 'Customer', 'Amount (₹)', 'Valid Until', 'Status', 'Submitted Date'];
    const rows = quotes.map((q) => [
      q.id,
      q.rfqId,
      q.customerName,
      q.grandTotal,
      q.validityDate,
      q.status,
      q.submittedDate || '—',
    ]);
    const content = [headers, ...rows].map((r) => r.join(',')).join('\n');
    return content;
  },

  downloadPDF: (quote: Quotation) => {
    // Generate dummy PDF download for local client compatibility fallback
    const link = document.createElement('a');
    link.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(`Quotation ${quote.id}\nRFQ: ${quote.rfqId}\nTotal: ₹${quote.grandTotal}`);
    link.setAttribute('download', `Quotation_${quote.id}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },
};
