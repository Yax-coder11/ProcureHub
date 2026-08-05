import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart3,
  FileSpreadsheet,
  Download,
  TrendingUp,
  Users,
  FileText,
  CreditCard,
  Building2,
  DollarSign,
  PieChart as PieChartIcon,
  RefreshCw,
  Search,
} from 'lucide-react'
import { reportService } from '../../services/reportService'
import { useToast } from '../../components/ui/toast'
import { Button } from '../../components/ui/button'
import { Badge } from '../../components/ui/badge'

export default function ReportsPage() {
  const { toast } = useToast()
  const [activeReportType, setActiveReportType] = React.useState('vendor-performance')
  const [searchTerm, setSearchTerm] = React.useState('')
  const [isExporting, setIsExporting] = React.useState(false)

  // 1. Fetch Analytics KPI & Summary Data (Pandas Engine)
  const {
    data: analytics,
    isLoading: isAnalyticsLoading,
    refetch: refetchAnalytics,
  } = useQuery({
    queryKey: ['reportsAnalytics'],
    queryFn: () => reportService.getAnalytics(),
  })

  // 2. Fetch Selected Tabular Report Data (Pandas Engine)
  const {
    data: reportTable,
    isLoading: isTableLoading,
    refetch: refetchTable,
  } = useQuery({
    queryKey: ['reportTable', activeReportType],
    queryFn: () => reportService.getReportData(activeReportType),
  })

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0)
  }

  const handleExport = async (format) => {
    try {
      setIsExporting(true)
      toast({
        title: 'Generating Report File',
        description: `Exporting ${activeReportType} report to ${format.toUpperCase()} via Pandas...`,
        variant: 'info',
      })
      await reportService.exportReport(activeReportType, format)
      toast({
        title: 'Export Complete',
        description: `Successfully downloaded ${activeReportType} report in ${format.toUpperCase()} format.`,
        variant: 'success',
      })
    } catch (err) {
      toast({
        title: 'Export Failed',
        description: 'Failed to generate report export file.',
        variant: 'destructive',
      })
    } finally {
      setIsExporting(false)
    }
  }

  const reportOptions = [
    { id: 'vendor-performance', label: 'Vendor Performance', icon: Users, desc: 'Win rates, total PO value & payment totals' },
    { id: 'rfq', label: 'RFQ Sourcing Report', icon: FileText, desc: 'RFQ status counts, categories & priority breakdown' },
    { id: 'quotation', label: 'Quotation Bids Report', icon: DollarSign, desc: 'Quotation prices, bids & winning status' },
    { id: 'purchase-order', label: 'Purchase Order Report', icon: BarChart3, desc: 'PO financial totals & delivery tracking' },
    { id: 'invoice', label: 'Invoice Billing Report', icon: FileSpreadsheet, desc: 'Invoice status, due dates & amounts' },
    { id: 'payment', label: 'Payment Audit Report', icon: CreditCard, desc: 'Payment transactions, methods & clearance' },
    { id: 'monthly-spending', label: 'Monthly Spending Trajectory', icon: TrendingUp, desc: 'Month-by-month procurement spending' },
    { id: 'top-vendors', label: 'Top Vendors Ranking', icon: Building2, desc: 'Ranking top vendors by volume & revenue' },
  ]

  // Filter rows based on search
  const filteredRows = React.useMemo(() => {
    if (!reportTable?.rows) return []
    if (!searchTerm.trim()) return reportTable.rows

    const term = searchTerm.toLowerCase()
    return reportTable.rows.filter((row) =>
      Object.values(row).some((val) => String(val).toLowerCase().includes(term))
    )
  }, [reportTable, searchTerm])

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <style>{`
        input.report-search-box::placeholder {
          color: #94A3B8 !important;
          opacity: 1 !important;
        }
      `}</style>

      {/* Header & Controls */}
      <div className="flex flex-wrap justify-between items-center gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2" style={{ color: '#0F172A' }}>
            <BarChart3 className="h-7 w-7 text-brand-600" />
            Reports & Analytics Suite
          </h1>
          <p className="text-sm mt-1" style={{ color: '#64748B' }}>
            Dynamic database analytics calculated via <strong>Pandas DataFrames</strong> with instant Excel & CSV exports.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetchAnalytics()
              refetchTable()
            }}
            className="gap-1.5 text-xs"
            style={{ color: '#0F172A', fontWeight: 600 }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Analytics
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={isExporting}
            onClick={() => handleExport('csv')}
            className="gap-1.5 text-xs font-semibold"
            style={{ color: '#0F172A' }}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={isExporting}
            onClick={() => handleExport('excel')}
            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs font-semibold"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export Excel (.xlsx)
          </Button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 shadow-sm">
          <div className="flex justify-between items-center text-xs" style={{ color: '#475569', fontWeight: 600 }}>
            <span>TOTAL PO SPENDING</span>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-mono" style={{ color: '#0F172A', fontWeight: 700 }}>
            {formatCurrency(analytics?.kpi?.totalPOSpend)}
          </div>
          <div className="text-xs" style={{ color: '#64748B', fontWeight: 400 }}>
            Across {analytics?.kpi?.totalPOs || 0} Purchase Orders
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 shadow-sm">
          <div className="flex justify-between items-center text-xs" style={{ color: '#475569', fontWeight: 600 }}>
            <span>DISBURSED PAYMENTS</span>
            <CreditCard className="h-4 w-4 text-brand-500" />
          </div>
          <div className="text-2xl font-mono" style={{ color: '#0F172A', fontWeight: 700 }}>
            {formatCurrency(analytics?.kpi?.totalPaid)}
          </div>
          <div className="text-xs" style={{ color: '#64748B', fontWeight: 400 }}>
            Verified & paid invoices
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 shadow-sm">
          <div className="flex justify-between items-center text-xs" style={{ color: '#475569', fontWeight: 600 }}>
            <span>ACTIVE VENDORS</span>
            <Users className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="text-2xl" style={{ color: '#0F172A', fontWeight: 700 }}>
            {analytics?.kpi?.totalVendors || 0}
          </div>
          <div className="text-xs" style={{ color: '#64748B', fontWeight: 400 }}>
            Registered supplier accounts
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 shadow-sm">
          <div className="flex justify-between items-center text-xs" style={{ color: '#475569', fontWeight: 600 }}>
            <span>TOTAL RFQS & INVOICES</span>
            <PieChartIcon className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl" style={{ color: '#0F172A', fontWeight: 700 }}>
            {analytics?.kpi?.totalRFQs || 0} RFQs / {analytics?.kpi?.totalInvoices || 0} Invoices
          </div>
          <div className="text-xs" style={{ color: '#64748B', fontWeight: 400 }}>
            Procurement cycle entries
          </div>
        </div>

      </div>

      {/* Analytics Visual Summaries (Monthly Spending & Top Vendors) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Monthly Spending Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="flex items-center gap-2 text-sm" style={{ color: '#0F172A', fontWeight: 600 }}>
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              Monthly Spending Trajectory
            </h3>
            <Badge variant="outline" className="text-xs">Month-by-Month</Badge>
          </div>

          {analytics?.monthlySpending && analytics.monthlySpending.length > 0 ? (
            <div className="space-y-3">
              {analytics.monthlySpending.map((m, idx) => {
                const maxVal = Math.max(...analytics.monthlySpending.map((item) => item.total_po_spending), 1)
                const pct = Math.round((m.total_po_spending / maxVal) * 100)
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span style={{ color: '#64748B' }}>{m.month} ({m.po_count} POs)</span>
                      <span className="font-mono" style={{ color: '#475569' }}>{formatCurrency(m.total_po_spending)}</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-xs py-6 text-center" style={{ color: '#64748B' }}>No spending trajectory data available yet.</div>
          )}
        </div>

        {/* Top Vendors Ranking Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="flex items-center gap-2 text-sm" style={{ color: '#0F172A', fontWeight: 600 }}>
              <Building2 className="h-4 w-4 text-brand-500" />
              Top Vendors by PO Volume
            </h3>
            <Badge variant="outline" className="text-xs">Rankings</Badge>
          </div>

          {analytics?.topVendors && analytics.topVendors.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {analytics.topVendors.map((v, idx) => (
                <div key={idx} className="py-2.5 flex justify-between items-center text-xs">
                  <div>
                    <span className="font-semibold" style={{ color: '#334155' }}>{v.vendor_name}</span>
                    <div className="text-[11px]" style={{ color: '#64748B' }}>Win Rate: {v.win_rate_pct}%</div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="font-bold" style={{ color: '#475569' }}>{formatCurrency(v.total_po_value)}</div>
                    <div className="text-emerald-700 text-[11px] font-semibold">Paid: {formatCurrency(v.total_paid_amount)}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs py-6 text-center" style={{ color: '#64748B' }}>No vendor ranking data available yet.</div>
          )}
        </div>

      </div>

      {/* Dynamic Report Module Explorer */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm">

        {/* Module Switcher Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
          {reportOptions.map((opt) => {
            const Icon = opt.icon
            const isActive = activeReportType === opt.id
            return (
              <button
                key={opt.id}
                onClick={() => setActiveReportType(opt.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${isActive
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                style={!isActive ? { color: '#64748B' } : undefined}
              >
                <Icon className="h-3.5 w-3.5" />
                {opt.label}
              </button>
            )
          })}
        </div>

        {/* Search & Export Toolbar */}
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search report records..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 rounded-lg bg-slate-50 report-search-box focus:outline-none focus:ring-1 focus:ring-brand-500"
              style={{ color: '#0F172A' }}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono" style={{ color: '#64748B' }}>
              Total Records: {filteredRows.length}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={isExporting}
              onClick={() => handleExport('excel')}
              className="gap-1 text-xs"
              style={{ color: '#0F172A', fontWeight: 600 }}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              Download .XLSX
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isExporting}
              onClick={() => handleExport('csv')}
              className="gap-1 text-xs"
              style={{ color: '#0F172A', fontWeight: 600 }}
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              Download .CSV
            </Button>
          </div>
        </div>

        {/* Tabular Report Data View */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          {isTableLoading ? (
            <div className="p-8 text-center text-xs" style={{ color: '#64748B' }}>Loading report DataFrame from database...</div>
          ) : filteredRows.length === 0 ? (
            <div className="p-8 text-center text-xs" style={{ color: '#64748B' }}>No records found matching search query.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead
                className="border-b uppercase tracking-wider"
                style={{
                  backgroundColor: '#F8FAFC',
                  color: '#334155',
                  fontWeight: 600,
                  borderColor: '#E5E7EB'
                }}
              >
                <tr>
                  {reportTable.columns.map((col, idx) => (
                    <th key={idx} className="p-3">
                      {col.replace(/_/g, ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/60 transition-colors">
                    {reportTable.columns.map((col, cIdx) => {
                      const val = row[col]
                      let displayVal = val
                      const isCurrency = typeof val === 'number' && (
                        col.includes('amount') ||
                        col.includes('price') ||
                        col.includes('value') ||
                        col.includes('total') ||
                        col.includes('spend')
                      );
                      if (isCurrency) {
                        displayVal = formatCurrency(val)
                      }

                      // Dynamic contrast styling helper
                      let cellStyle = { color: '#0F172A' };
                      const isEmail = String(col).toLowerCase().includes('email');
                      const isNumber = typeof val === 'number' && !isCurrency;
                      const isSecondary = col === 'description' || col === 'notes' || col === 'remarks' || col === 'created_at' || col === 'updated_at';

                      if (isEmail) {
                        cellStyle = { color: '#475569' };
                      } else if (isSecondary) {
                        cellStyle = { color: '#64748B' };
                      } else if (isCurrency || isNumber) {
                        cellStyle = { color: '#0F172A' };
                      }

                      return (
                        <td key={cIdx} className="p-3 font-medium" style={cellStyle}>
                          {col === 'status' ? (
                            <Badge
                              variant="outline"
                              className="text-[11px] capitalize px-2 py-0.5 font-bold"
                              style={{
                                color: String(val).toLowerCase() === 'active' || String(val).toLowerCase() === 'approved' || String(val).toLowerCase() === 'paid' || String(val).toLowerCase() === 'winner'
                                  ? '#16A34A'
                                  : String(val).toLowerCase() === 'inactive' || String(val).toLowerCase() === 'rejected' || String(val).toLowerCase() === 'cancelled' || String(val).toLowerCase() === 'overdue'
                                    ? '#DC2626'
                                    : '#64748B',
                                borderColor: 'currentColor',
                                backgroundColor: 'transparent'
                              }}
                            >
                              {String(val)}
                            </Badge>
                          ) : (
                            String(displayVal ?? 'N/A')
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>

    </div>
  )
}
