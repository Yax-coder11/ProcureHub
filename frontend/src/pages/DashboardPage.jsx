import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import useDashboard from '../hooks/useDashboard'
import PageShell from '../components/ui/PageShell'
import StatCard from '../components/ui/StatCard'
import DataTable from '../components/ui/DataTable'
import StatusBadge from '../components/ui/StatusBadge'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import { UniversalDashboardCharts } from '../components/dashboard/UniversalDashboardCharts'

// ---------------------------------------------------------------------------
// Formatters
// ---------------------------------------------------------------------------

const DATE_KEYS = new Set(['created_at', 'updated_at', 'submitted_at', 'due_date', 'deadline'])
const MONEY_KEYS = new Set(['total_amount', 'total_price', 'amount', 'unit_price'])

function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}

function fmtCurrency(val) {
  if (val === null || val === undefined) return '—'
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: 0,
  }).format(val)
}

function renderCell(col, row) {
  const val = row[col.key]
  if (col.key === 'status') return <StatusBadge status={val} />
  if (DATE_KEYS.has(col.key)) return fmtDate(val)
  if (MONEY_KEYS.has(col.key)) return fmtCurrency(val)
  if (val === null || val === undefined || val === '') return '—'
  return val
}

// ---------------------------------------------------------------------------
// Role metadata — page titles and greetings.
// ---------------------------------------------------------------------------

const ROLE_META = {
  admin: {
    title: 'Administration Workspace',
    roleName: 'Administrator',
    subtitle: 'System-wide logistical overview. All counts are live from the database.',
  },
  procurement_officer: {
    title: 'Procurement Workspace',
    roleName: 'Procurement Officer',
    subtitle: 'Manage vendors, RFQs, quotations, and purchase orders.',
  },
  manager: {
    title: 'Management Control',
    roleName: 'Manager',
    subtitle: 'Review and approve purchase orders raised by procurement.',
  },
  vendor: {
    title: 'Vendor Workspace',
    roleName: 'Vendor Partner',
    subtitle: 'Track your assigned RFQs, quotations, orders, and invoices.',
  },
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StatsGrid({ stats }) {
  if (!stats?.length) return null
  const colClass = stats.length <= 3
    ? 'col-12 col-md-6 col-xl-4'
    : `col-12 col-sm-6 col-xl-${Math.max(2, Math.floor(12 / Math.min(stats.length, 6)))}`
  return (
    <div className="row g-4">
      {stats.map((stat) => (
        <div key={stat.key} className={colClass}>
          <StatCard
            title={stat.title}
            value={stat.value}
            detail={stat.detail}
            icon={<i className={`bi ${stat.icon}`} />}
            tone={stat.tone}
          />
        </div>
      ))}
    </div>
  )
}

function QuickActions({ actions, role }) {
  const navigate = useNavigate()

  const filteredActions = (actions || []).filter((action) => {
    if (role === 'vendor' && (action?.label?.toLowerCase().includes('purchase order') || action?.label?.toLowerCase().includes('po'))) {
      return false
    }
    return true
  })

  if (!filteredActions?.length) return null

  const formatActionLabel = (label) => {
    const l = label.toLowerCase()
    if (l.includes('create') || l.includes('add') || l.includes('raise') || l.includes('new')) {
      return `+ ${label}`
    }
    return label
  }

  return (
    <div className="card shadow-none border border-slate-200 mb-4 bg-white rounded-2xl">
      <div className="card-body p-4">
        <h6 
          className="text-slate-500 font-bold uppercase tracking-wider text-[10px] mb-3"
          style={{ letterSpacing: '0.08em' }}
        >
          Quick Actions
        </h6>
        <div className="d-flex flex-wrap gap-2">
          {filteredActions.map((action) => (
            <button
              key={action.label}
              onClick={() => navigate(action.path)}
              className={`btn rounded-full text-xs font-semibold px-4 py-2 hover:scale-105 active:scale-98 transition-all duration-200 ${
                action.tone === 'primary' 
                  ? 'btn-primary shadow-sm' 
                  : 'btn-outline-secondary border-slate-200'
              }`}
              type="button"
            >
              {formatActionLabel(action.label)}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function ActivitySection({ section, columns, rows }) {
  const enriched = columns.map((col) => ({
    ...col,
    render: (row) => renderCell(col, row),
  }))
  return (
    <div className="mb-4">
      <h6 
        className="text-slate-500 font-bold text-uppercase tracking-wider text-[10px] mb-3 border-bottom border-slate-100 pb-2"
        style={{ letterSpacing: '0.08em' }}
      >
        {section}
      </h6>
      <DataTable
        columns={enriched}
        rows={rows}
        emptyMessage={`No active ${section.toLowerCase()} found.`}
      />
    </div>
  )
}

function ErrorBanner({ message, onRetry }) {
  return (
    <div className="alert alert-danger border-danger border-opacity-20 bg-red-50 text-red-700 d-flex align-items-center justify-content-between rounded-xl px-4 py-3 text-sm" role="alert">
      <span className="d-flex align-items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
        {message}
      </span>
      <button className="btn btn-sm btn-outline-danger border-red-200 text-red-700 font-bold uppercase tracking-wider text-[10px] rounded-lg bg-white px-3" onClick={onRetry}>
        Retry Connection
      </button>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

function DashboardPage() {
  const { user, role } = useAuth()
  const { stats, quickActions, activities, charts, loading, error, refresh } = useDashboard()

  if (!user) return null

  const meta = ROLE_META[role] ?? { title: 'Dashboard', roleName: 'User', subtitle: '' }
  const displayGreeting = user.first_name || user.username || 'Officer'
  const greetingText = `Welcome, ${meta.roleName}`

  // Only admin and vendor see the Recent Activity card
  const showActivity = role === 'admin' || role === 'vendor'

  return (
    <PageShell
      breadcrumbItems={[{ label: 'Home', href: '/' }, { label: meta.title }]}
      title={meta.title}
      subtitle=""
    >
      {/* ── Premium Dashboard Hero Greeting ── */}
      <div className="mb-5 py-4 border-bottom border-slate-200 d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
        <div>
          <span 
            className="text-[9px] font-extrabold text-primary bg-primary bg-opacity-10 px-2.5 py-1 rounded-full uppercase tracking-widest border border-blue-100 animate-fade-in"
          >
            Live Workspace Feed
          </span>
          <h1 className="text-slate-900 font-black tracking-tight mt-3 mb-2" style={{ fontSize: '40px', fontWeight: 800 }}>
            {greetingText}
          </h1>
          <p className="text-slate-500 text-sm md:text-base font-light mb-0 leading-relaxed max-w-2xl">
            Welcome back, {displayGreeting}. {meta.subtitle}
          </p>
        </div>
        <button
          className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2 border-slate-200 hover:scale-105"
          onClick={refresh}
          title="Refresh dashboard"
          type="button"
          style={{ fontSize: '11px', padding: '8px 14px', borderRadius: '8px' }}
        >
          <i className="bi bi-arrow-clockwise text-slate-500" />
          <span className="uppercase tracking-wider font-bold text-slate-700">Refresh Overview</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Synching database charts…" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={refresh} />
      ) : (
        <div className="d-flex flex-column gap-5 animate-fade-in">
          {/* Key Metrics grid */}
          <StatsGrid stats={stats} />

          {/* Quick actions toolbar */}
          <QuickActions actions={quickActions} role={role} />

          {/* Recharts Analytics Section */}
          <UniversalDashboardCharts charts={charts} isLoading={loading} role={role} />

          {/* Recent Activity timeline */}
          {showActivity && (
            <div className="card shadow-none border border-slate-200 bg-white rounded-2xl">
              <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom border-slate-100">
                  <div>
                    <h5 className="text-slate-800 font-bold uppercase tracking-wider text-xs m-0">Recent Activity Log</h5>
                    <p className="text-slate-400 text-xs font-light mt-1 mb-0">Timeline logs updated in real-time.</p>
                  </div>
                </div>

                {activities.length === 0 ? (
                  <div className="text-center text-slate-400 py-5">
                    <svg className="w-12 h-12 mx-auto stroke-slate-300" viewBox="0 0 24 24" fill="none" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
                    </svg>
                    <p className="mt-3 mb-0 text-xs font-medium uppercase tracking-wider text-slate-500">No new log traces found</p>
                  </div>
                ) : (
                  activities.map((section) => (
                    <ActivitySection
                      key={section.section}
                      section={section.section}
                      columns={section.columns}
                      rows={section.rows}
                    />
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </PageShell>
  )
}

export default DashboardPage
