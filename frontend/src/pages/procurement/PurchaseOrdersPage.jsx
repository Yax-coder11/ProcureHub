import { useState, useEffect, useCallback } from 'react'
import PageShell from '../../components/ui/PageShell'
import StatusBadge from '../../components/ui/StatusBadge'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import StatCard from '../../components/ui/StatCard'
import SearchBar from '../../components/ui/SearchBar'
import FilterBar from '../../components/ui/FilterBar'
import { SecondaryButton } from '../../components/ui/Buttons'
import { purchaseOrderService } from '../../services/purchaseOrderService'

export default function PurchaseOrdersPage() {
  const [pos, setPos] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  })

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm)
    }, 250)
    return () => clearTimeout(handler)
  }, [searchTerm])

  // Fetch POs
  const fetchPOs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await purchaseOrderService.getPurchaseOrders({
        search: debouncedSearch,
        status: statusFilter,
        pageSize: 100,
      })
      const rows = result.rows || []
      setPos(rows)
      setTotal(result.total || rows.length)

      setStats({
        total: rows.length,
        pending: rows.filter(p => p.status === 'pending_approval').length,
        approved: rows.filter(p => p.status === 'approved' || p.status === 'fulfilled').length,
        rejected: rows.filter(p => p.status === 'rejected').length,
      })
    } catch (err) {
      console.error('Failed to fetch POs:', err)
      setError('Failed to load purchase orders.')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, statusFilter])

  useEffect(() => {
    fetchPOs()
  }, [fetchPOs])

  const fmtCurrency = (amt) => `₹${Number(amt || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—')

  return (
    <PageShell
      breadcrumbItems={[{ label: 'Home', href: '/procurement/dashboard' }, { label: 'Purchase Orders' }]}
      title="Purchase Orders Registry"
      subtitle="Track generated purchase orders, review manager clearance statuses, and monitor vendor releases."
      actions={
        <SecondaryButton onClick={fetchPOs}>
          Refresh List
        </SecondaryButton>
      }
    >
      {/* Stat Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Total POs Raised" value={stats.total} icon="bag-check" tone="primary" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Pending Approval" value={stats.pending} icon="hourglass-split" tone="warning" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Manager Approved" value={stats.approved} icon="check-circle" tone="success" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Rejected" value={stats.rejected} icon="x-circle" tone="danger" />
        </div>
      </div>

      {/* Main PO Table */}
      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body">
          <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
            <h5 className="fw-semibold mb-0">Purchase Orders</h5>
            <FilterBar>
              <SearchBar
                placeholder="Search by PO #, Vendor, RFQ..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <select
                className="form-select select-field"
                style={{ width: '180px', height: '40px' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="pending_approval">Pending Approval</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </FilterBar>
          </div>

          {loading ? (
            <div className="py-5 text-center">
              <LoadingSpinner label="Loading purchase orders..." />
            </div>
          ) : error ? (
            <div className="p-4 text-center text-danger">{error}</div>
          ) : pos.length === 0 ? (
            <div className="py-5 text-center text-muted">
              <i className="bi bi-bag-x fs-1 d-block mb-2 text-slate-400"></i>
              <h6 className="fw-semibold text-slate-700">No Purchase Orders Found</h6>
              <p className="text-xs text-slate-500 mb-0">No purchase orders match your active search filters.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light text-uppercase text-xs font-mono text-slate-650">
                  <tr>
                    <th className="ps-3">PO Number</th>
                    <th>RFQ Reference</th>
                    <th>Vendor Name</th>
                    <th className="text-end">Total Amount</th>
                    <th>Requested By</th>
                    <th>Approved By</th>
                    <th>Created Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pos.map((po) => (
                    <tr key={po.id}>
                      <td className="ps-3 fw-bold text-slate-800">{po.poNumber}</td>
                      <td className="text-slate-700">{po.rfqId || '—'}</td>
                      <td className="fw-semibold text-brand-700">{po.supplierName}</td>
                      <td className="text-end fw-extrabold text-slate-900 font-mono">{fmtCurrency(po.grandTotal)}</td>
                      <td className="text-slate-600 text-xs">{po.created_by_username || '—'}</td>
                      <td className="text-slate-600 text-xs">{po.approved_by_username || '—'}</td>
                      <td className="text-slate-500 text-xs">{fmtDate(po.orderDate)}</td>
                      <td>
                        <StatusBadge status={po.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PageShell>
  )
}
