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

export function UniversalDashboardCharts({ charts, isLoading }) {
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(val || 0)
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 my-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-64 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-xl p-4" />
        ))}
      </div>
    )
  }

  // 1. Prepare RFQ Status Donut Data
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

  // 2. Prepare PO Status Bar Data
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

  // 3. Prepare Invoice Status Donut Data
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

  // 4. Prepare Payment Method Data
  const paymentData = Object.entries(charts?.payment_status || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' ').toUpperCase(),
    count: Number(value),
  }))

  // 5. Monthly Spending Area Data
  const spendingData = (charts?.monthly_spending || []).map((item) => ({
    month: item.month,
    spending: Number(item.total_po_spending || 0),
  }))

  // 6. Vendor Performance Bar Data
  const vendorPerfData = (charts?.vendor_performance || []).map((v) => ({
    name: v.vendor_name,
    poValue: Number(v.total_po_value || 0),
    winRate: Number(v.win_rate_pct || 0),
  }))

  return (
    <div className="space-y-6 my-6">
      
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-brand-500 inline-block" />
            Live Procurement & Financial Analytics Charts
          </h3>
          <p className="text-xs text-slate-500">Database-driven real-time visual distributions updated on every action.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        
        {/* Chart 1: RFQ Status Distribution */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
            RFQ Status Distribution
          </h4>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={rfqData.length > 0 ? rfqData : [{ name: 'EMPTY', value: 1, color: '#e2e8f0' }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {rfqData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-2 gap-y-1 justify-center mt-2">
            {rfqData.map((entry, idx) => (
              <span key={idx} className="text-[11px] font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name} ({entry.value})
              </span>
            ))}
          </div>
        </div>

        {/* Chart 2: Purchase Order Status */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
            Purchase Order Status Breakdown
          </h4>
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
        </div>

        {/* Chart 3: Invoice Status Distribution */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
            Invoice Billing Status
          </h4>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={invoiceData.length > 0 ? invoiceData : [{ name: 'EMPTY', value: 1, color: '#e2e8f0' }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {invoiceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-2 gap-y-1 justify-center mt-2">
            {invoiceData.map((entry, idx) => (
              <span key={idx} className="text-[11px] font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name} ({entry.value})
              </span>
            ))}
          </div>
        </div>

        {/* Chart 4: Payment Methods Distribution */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
            Payment Volume & Methods
          </h4>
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
        </div>

        {/* Chart 5: Monthly Spending Trajectory */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
            Monthly Spending Trajectory (INR)
          </h4>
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
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} tickFormatter={(val) => formatCurrency(val)} />
                <Tooltip formatter={(val) => [formatCurrency(val), 'Spend']} />
                <Area type="monotone" dataKey="spending" stroke="#10b981" strokeWidth={2} fill="url(#spendGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 6: Vendor Performance Ranking */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
            Vendor Performance Ranking
          </h4>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={vendorPerfData} margin={{ top: 5, right: 10, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" stroke="#94a3b8" fontSize={10} tickFormatter={(val) => formatCurrency(val)} />
                <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip formatter={(val) => [formatCurrency(val), 'PO Volume']} />
                <Bar dataKey="poValue" fill="#6366f1" radius={[0, 4, 4, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

    </div>
  )
}
