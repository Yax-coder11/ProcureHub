import { useState, useEffect, useCallback } from 'react'
import PageShell from '../../components/ui/PageShell'
import StatusBadge from '../../components/ui/StatusBadge'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import StatCard from '../../components/ui/StatCard'
import SearchBar from '../../components/ui/SearchBar'
import FilterBar from '../../components/ui/FilterBar'
import { SecondaryButton } from '../../components/ui/Buttons'
import { purchaseOrderService } from '../../services/purchaseOrderService'

export default function ApprovalsPage() {
  const [pos, setPos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('pending_approval')

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm)
    }, 250)
    return () => clearTimeout(handler)
  }, [searchTerm])

  // Fetch Pending POs
  const fetchPendingPOs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await purchaseOrderService.getPurchaseOrders({
        search: debouncedSearch,
        status: statusFilter,
        pageSize: 100,
      })
      setPos(result.rows || [])
    } catch (err) {
      console.error('Failed to fetch pending POs:', err)
      setError('Failed to load pending approval items.')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, statusFilter])

  useEffect(() => {
    fetchPendingPOs()
  }, [fetchPendingPOs])

  const handleApprove = async (po) => {
    setSuccessMsg(null)
    try {
      await purchaseOrderService.approvePurchaseOrder(po.rawId || po.id)
      setSuccessMsg(`Purchase Order ${po.poNumber} has been ACCEPTED & APPROVED successfully!`)
      fetchPendingPOs()
    } catch (err) {
      alert(err?.response?.data?.detail || 'Failed to accept purchase order.')
    }
  }

  const handleReject = async (po) => {
    setSuccessMsg(null)
    try {
      await purchaseOrderService.rejectPurchaseOrder(po.rawId || po.id)
      setSuccessMsg(`Purchase Order ${po.poNumber} has been REJECTED.`)
      fetchPendingPOs()
    } catch (err) {
      alert(err?.response?.data?.detail || 'Failed to reject purchase order.')
    }
  }

  const fmtCurrency = (amt) => `₹${Number(amt || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—')

  return (
    <PageShell
      breadcrumbItems={[{ label: 'Home', href: '/manager/dashboard' }, { label: 'Approvals' }]}
      title="Manager Approval Queue"
      subtitle="Review pending purchase orders raised by procurement officers, verify commitments, and issue approvals."
      actions={
        <SecondaryButton onClick={fetchPendingPOs}>
          Refresh Queue
        </SecondaryButton>
      }
    >
      {/* Alert Banner for Actions */}
      {successMsg && (
        <div className="alert alert-success alert-dismissible fade show d-flex align-items-center mb-4" role="alert">
          <i className="bi bi-check-circle-fill me-2 fs-5"></i>
          <div>{successMsg}</div>
          <button type="button" className="btn-close" onClick={() => setSuccessMsg(null)}></button>
        </div>
      )}

      {/* Main PO Table */}
      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body">
          <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
            <h5 className="fw-semibold mb-0">Manager Approvals</h5>
            <FilterBar>
              <SearchBar
                placeholder="Search POs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <select
                className="form-select select-field"
                style={{ width: '180px', height: '40px' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="pending_approval">Pending Approval</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="all">All Statuses</option>
              </select>
            </FilterBar>
          </div>

          {loading ? (
            <div className="py-5 text-center">
              <LoadingSpinner label="Loading pending approvals..." />
            </div>
          ) : error ? (
            <div className="p-4 text-center text-danger">{error}</div>
          ) : pos.length === 0 ? (
            <div className="py-5 text-center text-muted">
              <i className="bi bi-check2-all fs-1 d-block mb-2 text-success"></i>
              <h6 className="fw-semibold text-slate-700">No Pending Approvals</h6>
              <p className="text-xs text-slate-500 mb-0">All raised purchase orders have been processed and cleared.</p>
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
                    <th>Created Date</th>
                    <th>Status</th>
                    <th className="text-center pe-3">Actions</th>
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
                      <td className="text-slate-500 text-xs">{fmtDate(po.orderDate)}</td>
                      <td>
                        <StatusBadge status={po.status} />
                      </td>
                      <td className="text-center pe-3">
                        {po.status === 'pending_approval' ? (
                          <div className="d-flex justify-content-center gap-1.5">
                            <button
                              className="btn btn-sm btn-success fw-semibold px-2.5 shadow-sm text-xs d-inline-flex align-items-center gap-1"
                              onClick={() => handleApprove(po)}
                            >
                              <i className="bi bi-check-circle"></i> Accept
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger fw-semibold px-2.5 text-xs d-inline-flex align-items-center gap-1"
                              onClick={() => handleReject(po)}
                            >
                              <i className="bi bi-x-circle"></i> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 font-mono">Processed</span>
                        )}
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
