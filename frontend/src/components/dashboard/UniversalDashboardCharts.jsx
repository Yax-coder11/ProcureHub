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

// ── Currency Formatter ──────────────────────────────────────────────────────

const formatCurrency = (val) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(val || 0)

// ── Reusable Custom Tooltip ──────────────────────────────────────────────────

function CustomTooltip({ active, payload, label, formatter }) {
  if (active && payload && payload.length) {
    return (
      <div 
        className="bg-white border border-slate-200 px-3 py-2.5 rounded-xl shadow-md text-xs font-semibold animate-fade-in"
        style={{ fontFamily: 'Inter, sans-serif' }}
      >
        <p className="text-slate-400 mb-1.5 uppercase tracking-wider text-[9px] font-bold">{label}</p>
        {payload.map((p, i) => {
          const displayVal = formatter ? formatter(p.value) : p.value
          return (
            <div key={i} className="d-flex align-items-center gap-2 text-slate-800 py-0.5">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: p.color || p.fill }} />
              <span>{p.name}: {displayVal}</span>
            </div>
          )
        })}
      </div>
    )
  }
  return null
}

// ── Chart Wrapper Card ──────────────────────────────────────────────────────

function ChartCard({ title, subtitle, children, heightClass = 'h-64' }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-none hover:shadow-sm transition-shadow duration-200 flex flex-col justify-between">
      <div className="mb-4">
        <h4 
          className="text-slate-500 font-bold uppercase tracking-wider text-[10px] m-0"
          style={{ letterSpacing: '0.08em' }}
        >
          {title}
        </h4>
        {subtitle && (
          <p className="text-slate-400 text-xs font-light mt-1 mb-0">{subtitle}</p>
        )}
      </div>
      <div className={`${heightClass} w-full flex-grow-1`}>
        {children}
      </div>
    </div>
  )
}

// ── Reusable Donut Chart ────────────────────────────────────────────────────

function DonutChart({ data, colorKey = 'color' }) {
  const isNoData = data.length === 0 || data.every(d => d.value === 0)
  const chartData = isNoData 
    ? [{ name: 'NO ACTIVE DATA', value: 1, color: '#f1f5f9' }] 
    : data

  return (
    <div className="d-flex flex-column h-100 justify-content-between">
      <div className="w-full flex-grow-1" style={{ minHeight: '140px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={62}
              paddingAngle={isNoData ? 0 : 3}
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry[colorKey] || '#64748b'} />
              ))}
            </Pie>
            {!isNoData && <Tooltip content={<CustomTooltip />} />}
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="d-flex flex-wrap gap-x-3 gap-y-1.5 justify-content-center mt-3 border-top border-slate-100 pt-3">
        {isNoData ? (
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">No active items</span>
        ) : (
          data.map((entry, idx) => (
            <span
              key={idx}
              className="text-[10px] font-bold text-slate-500 flex items-center gap-1.5 uppercase tracking-wide"
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: entry[colorKey] || '#64748b' }} />
              {entry.name} ({entry.value})
            </span>
          ))
        )}
      </div>
    </div>
  )
}

// ── Chart Skeleton Loader ──────────────────────────────────────────────────

function ChartSkeleton() {
  return (
    <div className="space-y-6 my-6">
      <div className="h-80 bg-slate-100 animate-pulse rounded-2xl p-5" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-64 bg-slate-100 animate-pulse rounded-2xl p-5" />
        <div className="h-64 bg-slate-100 animate-pulse rounded-2xl p-5" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="h-60 bg-slate-100 animate-pulse rounded-2xl p-5" />
        <div className="h-60 bg-slate-100 animate-pulse rounded-2xl p-5" />
        <div className="h-60 bg-slate-100 animate-pulse rounded-2xl p-5" />
      </div>
    </div>
  )
}

// ── Procurement Officer / Manager Charts ──────────────────────────────────────

function ProcurementCharts({ charts }) {
  // RFQ Status
  const rfqStatusColors = {
    open: '#2563EB',
    assigned: '#8B5CF6',
    quoted: '#F59E0B',
    approved: '#16A34A',
    closed: '#64748B',
    rejected: '#EF4444',
  }
  const rfqData = Object.entries(charts?.rfq_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' '),
    value: Number(value),
    color: rfqStatusColors[name] || '#64748B',
  }))

  // PO Status
  const poStatusColors = {
    draft: '#64748B',
    pending_approval: '#F59E0B',
    approved: '#2563EB',
    accepted: '#16A34A',
    vendor_rejected: '#EF4444',
    closed: '#16A34A',
    cancelled: '#64748B',
  }
  const poData = Object.entries(charts?.po_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    value: Number(value),
    fill: poStatusColors[name] || '#2563EB',
  }))

  // Invoice Billing Status
  const invStatusColors = {
    submitted: '#2563EB',
    pending: '#F59E0B',
    verified: '#8B5CF6',
    partially_paid: '#0EA5E9',
    paid: '#16A34A',
    cancelled: '#EF4444',
  }
  const invoiceData = Object.entries(charts?.invoice_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' '),
    value: Number(value),
    color: invStatusColors[name] || '#0EA5E9',
  }))

  // Payment Volume and Methods
  const paymentData = Object.entries(charts?.payment_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    count: Number(value),
  }))

  // Monthly Spending
  const spendingData = (charts?.monthly_spending || []).map((item) => ({
    month: item.month,
    spending: Number(item.total_po_spending || 0),
  }))

  // Vendor Performance
  const vendorPerfData = (charts?.vendor_performance || []).map((v) => ({
    name: v.vendor_name,
    poValue: Number(v.total_po_value || 0),
  }))

  return (
    <div className="space-y-6">
      {/* 1. Primary Chart (Large) - Monthly Spend Trajectory */}
      <div className="w-full">
        <ChartCard 
          title="Monthly Spending Trajectory (USD)" 
          subtitle="Enterprise-wide cumulative purchase order value over time."
          heightClass="h-80"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={spendingData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis 
                dataKey="month" 
                stroke="#94A3B8" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false} 
                style={{ fontWeight: 500 }}
              />
              <YAxis
                stroke="#94A3B8"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => formatCurrency(val)}
                style={{ fontWeight: 500 }}
              />
              <Tooltip content={<CustomTooltip formatter={formatCurrency} />} />
              <Area
                type="monotone"
                dataKey="spending"
                name="Total Spending"
                stroke="#2563EB"
                strokeWidth={2.5}
                fill="url(#spendGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* 2. Medium Charts (Two) - Purchase Orders Breakdown & Vendor Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard 
          title="Purchase Order Status Breakdown" 
          subtitle="Count distribution of PO stages raised by procurement."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={poData} margin={{ top: 10, right: 5, left: -30, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis dataKey="name" stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} />
              <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" name="Count" radius={[6, 6, 0, 0]} maxBarSize={28}>
                {poData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard 
          title="Vendor Performance Ranking" 
          subtitle="Top vendors ordered by cumulative total contract value."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={vendorPerfData}
              margin={{ top: 5, right: 10, left: 10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
              <XAxis
                type="number"
                stroke="#94A3B8"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => formatCurrency(val)}
              />
              <YAxis type="category" dataKey="name" stroke="#94A3B8" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip formatter={formatCurrency} />} />
              <Bar dataKey="poValue" name="PO Value" fill="#8B5CF6" radius={[0, 6, 6, 0]} maxBarSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* 3. Small Charts (Three) - RFQ Distribution, Invoice, & Payment Methods */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <ChartCard title="RFQ Status Distribution" heightClass="h-60">
          <DonutChart data={rfqData} />
        </ChartCard>

        <ChartCard title="Invoice Billing Status" heightClass="h-60">
          <DonutChart data={invoiceData} />
        </ChartCard>

        <ChartCard title="Payment Volume &amp; Methods" heightClass="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={paymentData} margin={{ top: 10, right: 5, left: -30, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis dataKey="name" stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} />
              <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Transactions" fill="#16A34A" radius={[6, 6, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  )
}

// ── Vendor Charts ──────────────────────────────────────────────────────────

function VendorCharts({ charts }) {
  // RFQ Status
  const rfqStatusColors = {
    open: '#2563EB',
    assigned: '#8B5CF6',
    quoted: '#F59E0B',
    approved: '#16A34A',
    closed: '#64748B',
    rejected: '#EF4444',
  }
  const rfqData = Object.entries(charts?.rfq_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' '),
    value: Number(value),
    color: rfqStatusColors[name] || '#64748B',
  }))

  // Quotation Status
  const quoteStatusColors = {
    draft: '#64748B',
    submitted: '#2563EB',
    under_review: '#F59E0B',
    accepted: '#16A34A',
    selected: '#16A34A',
    rejected: '#EF4444',
  }
  const quotationData = Object.entries(charts?.quotation_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' '),
    value: Number(value),
    color: quoteStatusColors[name] || '#64748B',
  }))

  // PO Status
  const poStatusColors = {
    draft: '#64748B',
    pending_approval: '#F59E0B',
    approved: '#2563EB',
    accepted: '#16A34A',
    vendor_rejected: '#EF4444',
    fulfilled: '#16A34A',
    closed: '#059669',
    cancelled: '#64748B',
  }
  const poData = Object.entries(charts?.po_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    value: Number(value),
    fill: poStatusColors[name] || '#2563EB',
  }))

  // Invoice Status
  const invStatusColors = {
    submitted: '#2563EB',
    pending: '#F59E0B',
    pending_payment: '#F59E0B',
    verified: '#8B5CF6',
    partially_paid: '#0EA5E9',
    paid: '#16A34A',
    overdue: '#EF4444',
    cancelled: '#64748B',
  }
  const invoiceData = Object.entries(charts?.invoice_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' '),
    value: Number(value),
    color: invStatusColors[name] || '#0EA5E9',
  }))

  // Delivery Status
  const deliveryStatusColors = {
    pending: '#F59E0B',
    shipped: '#2563EB',
    delivered: '#16A34A',
  }
  const deliveryData = Object.entries(charts?.delivery_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' '),
    value: Number(value),
    color: deliveryStatusColors[name] || '#64748B',
  }))

  // Monthly Earnings
  const earningsData = (charts?.monthly_earnings || []).map((item) => ({
    month: item.month,
    earnings: Number(item.total_earnings || 0),
    billed: Number(item.total_billed || 0),
  }))

  return (
    <div className="space-y-6">
      {/* 1. Primary Chart (Large) - Monthly Earnings & Billing */}
      <div className="w-full">
        <ChartCard 
          title="Monthly Contract Revenue Trajectory (USD)" 
          subtitle="Overview of contract volume billed vs cash collections received."
          heightClass="h-80"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={earningsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="earnGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="billGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16A34A" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis dataKey="month" stroke="#94A3B8" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis
                stroke="#94A3B8"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => formatCurrency(val)}
              />
              <Tooltip
                content={
                  <CustomTooltip
                    formatter={formatCurrency}
                  />
                }
              />
              <Area
                type="monotone"
                dataKey="billed"
                name="Billed Value"
                stroke="#16A34A"
                strokeWidth={2}
                strokeDasharray="4 4"
                fill="url(#billGrad)"
              />
              <Area
                type="monotone"
                dataKey="earnings"
                name="Received Cash"
                stroke="#2563EB"
                strokeWidth={2.5}
                fill="url(#earnGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* 2. Medium Charts (Two) - Purchase Orders & Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard 
          title="My Purchase Order Status" 
          subtitle="Stage breakdown of orders assigned to your vendor profile."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={poData} margin={{ top: 10, right: 5, left: -30, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis dataKey="name" stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} />
              <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" name="Orders" radius={[6, 6, 0, 0]} maxBarSize={28}>
                {poData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard 
          title="My Invoice Billing Status" 
          subtitle="Distribution of invoices submitted for payment."
        >
          <DonutChart data={invoiceData} />
        </ChartCard>
      </div>

      {/* 3. Small Charts (Three) - RFQ, Quotations, & Delivery */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <ChartCard title="My Assigned RFQ Status" heightClass="h-60">
          <DonutChart data={rfqData} />
        </ChartCard>

        <ChartCard title="My Quotation Bid Status" heightClass="h-60">
          <DonutChart data={quotationData} />
        </ChartCard>

        <ChartCard title="My Shipment &amp; Deliveries" heightClass="h-60">
          <DonutChart data={deliveryData} />
        </ChartCard>
      </div>
    </div>
  )
}

// ── Public Export ──────────────────────────────────────────────────────────

export function UniversalDashboardCharts({ charts, isLoading, role }) {
  if (isLoading) {
    return <ChartSkeleton />
  }

  return (
    <div className="my-6">
      {role === 'vendor' ? (
        <VendorCharts charts={charts} />
      ) : (
        <ProcurementCharts charts={charts} />
      )}
    </div>
  )
}
