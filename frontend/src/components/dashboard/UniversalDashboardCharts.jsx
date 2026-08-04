import * as React from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts'

// ── Shared helpers ────────────────────────────────────────────────────────

const formatCurrency = (val) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(val || 0)

function ChartCard({ title, children }) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
      <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
        {title}
      </h4>
      {children}
    </div>
  )
}

function DonutChart({ data, colorKey = 'color' }) {
  return (
    <>
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.length > 0 ? data : [{ name: 'NO DATA', value: 1, color: '#e2e8f0' }]}
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={65}
              paddingAngle={3}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry[colorKey] || '#64748b'} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-x-2 gap-y-1 justify-center mt-2">
        {data.map((entry, idx) => (
          <span
            key={idx}
            className="text-[11px] font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1"
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry[colorKey] || '#64748b' }} />
            {entry.name} ({entry.value})
          </span>
        ))}
      </div>
    </>
  )
}

// ── Skeleton loader ────────────────────────────────────────────────────────

function ChartSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 my-6">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="h-64 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-xl p-4"
        />
      ))}
    </div>
  )
}

// ── Procurement / Admin / Manager charts ───────────────────────────────────

function ProcurementCharts({ charts }) {
  const rfqStatusColors = {
    open: '#3b82f6',
    assigned: '#8b5cf6',
    quoted: '#f59e0b',
    approved: '#10b981',
    closed: '#64748b',
    rejected: '#ef4444',
  }
  const rfqData = Object.entries(charts?.rfq_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    value: Number(value),
    color: rfqStatusColors[name] || '#64748b',
  }))

  const poStatusColors = {
    draft: '#94a3b8',
    pending_approval: '#f59e0b',
    approved: '#3b82f6',
    accepted: '#10b981',
    vendor_rejected: '#ef4444',
    closed: '#059669',
    cancelled: '#64748b',
  }
  const poData = Object.entries(charts?.po_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    value: Number(value),
    fill: poStatusColors[name] || '#6366f1',
  }))

  const invStatusColors = {
    submitted: '#3b82f6',
    pending: '#f59e0b',
    verified: '#8b5cf6',
    partially_paid: '#0ea5e9',
    paid: '#10b981',
    cancelled: '#ef4444',
  }
  const invoiceData = Object.entries(charts?.invoice_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    value: Number(value),
    color: invStatusColors[name] || '#0ea5e9',
  }))

  const paymentData = Object.entries(charts?.payment_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    count: Number(value),
  }))

  const spendingData = (charts?.monthly_spending || []).map((item) => ({
    month: item.month,
    spending: Number(item.total_po_spending || 0),
  }))

  const vendorPerfData = (charts?.vendor_performance || []).map((v) => ({
    name: v.vendor_name,
    poValue: Number(v.total_po_value || 0),
    winRate: Number(v.win_rate_pct || 0),
  }))

  return (
    <>
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-brand-500 inline-block" />
            Live Procurement &amp; Financial Analytics Charts
          </h3>
          <p className="text-xs text-slate-500">
            Database-driven real-time visual distributions updated on every action.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <ChartCard title="RFQ Status Distribution">
          <DonutChart data={rfqData} />
        </ChartCard>

        <ChartCard title="Purchase Order Status Breakdown">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={poData} margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={30}>
                  {poData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Invoice Billing Status">
          <DonutChart data={invoiceData} />
        </ChartCard>

        <ChartCard title="Payment Volume &amp; Methods">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentData} margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Monthly Spending Trajectory (INR)">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={spendingData} margin={{ top: 10, right: 5, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={10}
                  tickLine={false}
                  tickFormatter={(val) => formatCurrency(val)}
                />
                <Tooltip formatter={(val) => [formatCurrency(val), 'Spend']} />
                <Area
                  type="monotone"
                  dataKey="spending"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#spendGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Vendor Performance Ranking">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={vendorPerfData}
                margin={{ top: 5, right: 10, left: 20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  stroke="#94a3b8"
                  fontSize={10}
                  tickFormatter={(val) => formatCurrency(val)}
                />
                <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip formatter={(val) => [formatCurrency(val), 'PO Volume']} />
                <Bar dataKey="poValue" fill="#6366f1" radius={[0, 4, 4, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </>
  )
}

// ── Vendor-specific charts ─────────────────────────────────────────────────

function VendorCharts({ charts }) {
  // 1. My RFQ Status
  const rfqStatusColors = {
    open: '#3b82f6',
    assigned: '#8b5cf6',
    quoted: '#f59e0b',
    approved: '#10b981',
    closed: '#64748b',
    rejected: '#ef4444',
  }
  const rfqData = Object.entries(charts?.rfq_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    value: Number(value),
    color: rfqStatusColors[name] || '#64748b',
  }))

  // 2. My Quotation Status
  const quoteStatusColors = {
    draft: '#94a3b8',
    submitted: '#3b82f6',
    under_review: '#f59e0b',
    accepted: '#10b981',
    selected: '#059669',
    rejected: '#ef4444',
  }
  const quotationData = Object.entries(charts?.quotation_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    value: Number(value),
    color: quoteStatusColors[name] || '#64748b',
  }))

  // 3. My Purchase Order Status
  const poStatusColors = {
    draft: '#94a3b8',
    pending_approval: '#f59e0b',
    approved: '#3b82f6',
    accepted: '#10b981',
    vendor_rejected: '#ef4444',
    fulfilled: '#059669',
    closed: '#1d4ed8',
    cancelled: '#64748b',
  }
  const poData = Object.entries(charts?.po_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    value: Number(value),
    fill: poStatusColors[name] || '#6366f1',
  }))

  // 4. My Invoice Status
  const invStatusColors = {
    submitted: '#3b82f6',
    pending: '#f59e0b',
    pending_payment: '#f97316',
    verified: '#8b5cf6',
    partially_paid: '#0ea5e9',
    paid: '#10b981',
    overdue: '#dc2626',
    cancelled: '#64748b',
  }
  const invoiceData = Object.entries(charts?.invoice_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    value: Number(value),
    color: invStatusColors[name] || '#0ea5e9',
  }))

  // 5. My Delivery Status
  const deliveryStatusColors = {
    pending: '#f59e0b',
    shipped: '#3b82f6',
    delivered: '#10b981',
  }
  const deliveryData = Object.entries(charts?.delivery_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    value: Number(value),
    color: deliveryStatusColors[name] || '#64748b',
  }))

  // 6. My Monthly Earnings
  const earningsData = (charts?.monthly_earnings || []).map((item) => ({
    month: item.month,
    earnings: Number(item.total_earnings || 0),
    billed: Number(item.total_billed || 0),
  }))

  return (
    <>
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-brand-500 inline-block" />
            My Live Analytics
          </h3>
          <p className="text-xs text-slate-500">
            Real-time charts showing your own RFQs, quotations, orders, invoices, and earnings.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Chart 1: My Assigned RFQ Status */}
        <ChartCard title="My Assigned RFQ Status">
          <DonutChart data={rfqData} />
        </ChartCard>

        {/* Chart 2: My Quotation Status */}
        <ChartCard title="My Quotation Status">
          <DonutChart data={quotationData} />
        </ChartCard>

        {/* Chart 3: My Purchase Order Status */}
        <ChartCard title="My Purchase Order Status">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={poData} margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={30}>
                  {poData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* Chart 4: My Invoice Status */}
        <ChartCard title="My Invoice Status">
          <DonutChart data={invoiceData} />
        </ChartCard>

        {/* Chart 5: My Delivery Status */}
        <ChartCard title="My Delivery Status">
          <DonutChart data={deliveryData} />
        </ChartCard>

        {/* Chart 6: My Monthly Earnings (INR) */}
        <ChartCard title="My Monthly Earnings (INR)">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={earningsData} margin={{ top: 10, right: 5, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="earnGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="billGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={10}
                  tickLine={false}
                  tickFormatter={(val) => formatCurrency(val)}
                />
                <Tooltip
                  formatter={(val, name) => [
                    formatCurrency(val),
                    name === 'earnings' ? 'Received' : 'Billed',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="billed"
                  stroke="#10b981"
                  strokeWidth={1.5}
                  strokeDasharray="4 2"
                  fill="url(#billGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="earnings"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fill="url(#earnGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-4 justify-center mt-2">
            <span className="text-[11px] font-medium text-slate-600 flex items-center gap-1">
              <span className="w-3 h-0.5 bg-indigo-500 inline-block" /> Received
            </span>
            <span className="text-[11px] font-medium text-slate-600 flex items-center gap-1">
              <span className="w-3 h-0.5 bg-emerald-500 inline-block" style={{ borderTop: '1.5px dashed' }} /> Billed
            </span>
          </div>
        </ChartCard>
      </div>
    </>
  )
}

// ── Public export ──────────────────────────────────────────────────────────

export function UniversalDashboardCharts({ charts, isLoading, role }) {
  if (isLoading) {
    return <ChartSkeleton />
  }

  return (
    <div className="space-y-6 my-6">
      {role === 'vendor' ? (
        <VendorCharts charts={charts} />
      ) : (
        <ProcurementCharts charts={charts} />
      )}
    </div>
  )
}
