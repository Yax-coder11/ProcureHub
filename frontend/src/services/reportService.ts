import apiClient from '../api/apiClient';

export interface ReportSummary {
  kpi: {
    totalVendors: number;
    totalRFQs: number;
    totalPOs: number;
    totalInvoices: number;
    totalPOSpend: number;
    totalPaid: number;
  };
  monthlySpending: Array<{ month: string; total_po_spending: number; po_count: number }>;
  topVendors: Array<{ vendor_name: string; total_po_value: number; total_paid_amount: number; win_rate_pct: number }>;
  poStatusBreakdown: Record<string, number>;
  rfqStatusBreakdown: Record<string, number>;
  invoiceStatusBreakdown: Record<string, number>;
}

export interface ReportTableResponse {
  report_type: string;
  total_records: number;
  columns: string[];
  rows: Record<string, any>[];
}

export const reportService = {
  async getAnalytics(): Promise<ReportSummary> {
    const response = await apiClient.get('/dashboard/reports/analytics/');
    return response.data;
  },

  async getReportData(reportType: string): Promise<ReportTableResponse> {
    const response = await apiClient.get('/dashboard/reports/data/', {
      params: { type: reportType },
    });
    return response.data;
  },

  async exportReport(reportType: string, format: 'excel' | 'csv'): Promise<void> {
    const response = await apiClient.get('/dashboard/reports/export/', {
      params: { type: reportType, format },
      responseType: 'blob',
    });

    const extension = format === 'csv' ? 'csv' : 'xlsx';
    const blob = new Blob([response.data], {
      type: format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${reportType}_report.${extension}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
