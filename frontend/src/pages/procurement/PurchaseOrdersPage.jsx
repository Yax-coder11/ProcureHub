/**
 * PurchaseOrdersPage.jsx  —  Procurement Officer: Purchase Orders Registry
 *
 * Shows all POs with full status tracking.
 * For REJECTED POs:
 *   - Shows the manager's rejection remarks clearly
 *   - Provides "Edit & Resubmit" button to update notes and resubmit for re-approval
 *   - Does NOT touch RFQ, quotation winner, invoices, or payments
 */

import { useState, useEffect, useCallback } from 'react'
import PageShell from '../../components/ui/PageShell'
import StatusBadge from '../../components/ui/StatusBadge'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import StatCard from '../../components/ui/StatCard'
import SearchBar from '../../components/ui/SearchBar'
import FilterBar from '../../components/ui/FilterBar'
import { SecondaryButton } from '../../components/ui/Buttons'
import { ShoppingBag, Hourglass, CheckCircle2, XCircle } from 'lucide-react'
import { purchaseOrderService } from '../../services/purchaseOrderService'

export default function PurchaseOrdersPage() {
  const [pos, setPos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)

  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Stats
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 })

  // Detail / edit drawer
  const [detailPO, setDetailPO] = useState(null)
  const [editMode, setEditMode] = useState(false)

  // Resubmit form state
  const [resubmitNotes, setResubmitNotes] = useState('')
  const [resubmitting, setResubmitting] = useState(false)
  const [resubmitError, setResubmitError] = useState('')

  useEffect(() => {
    const h = setTimeout(() => setDebouncedSearch(searchTerm), 250)
    return () => clearTimeout(h)
  }, [searchTerm])

  const fetchPOs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await purchaseOrderService.getPurchaseOrders({
        search: debouncedSearch,
        status: statusFilter,
        pageSize: 200,
      })
      const rows = result.rows || []
      setPos(rows)
      setStats({
        total: rows.length,
        pending: rows.filter(p => p.status === 'pending_approval').length,
        approved: rows.filter(p => p.status === 'approved' || p.status === 'fulfilled').length,
        rejected: rows.filter(p => p.status === 'rejected').length,
      })
    } catch (err) {
      setError('Failed to load purchase orders.')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, statusFilter])

  useEffect(() => { fetchPOs() }, [fetchPOs])

  const openDetail = (po, editImmediately = false) => {
    setDetailPO(po)
    setEditMode(editImmediately)
    setResubmitNotes(po.notes || '')
    setResubmitError('')
  }

  const closeDetail = () => {
    setDetailPO(null)
    setEditMode(false)
    setResubmitNotes('')
    setResubmitError('')
  }

  // ── Resubmit rejected PO ─────────────────────────────────────────────
  const handleResubmit = async () => {
    setResubmitError('')
    setResubmitting(true)
    try {
      const updated = await purchaseOrderService.resubmitPurchaseOrder(
        detailPO.rawId || detailPO.id,
        { notes: resubmitNotes }
      )
      setSuccessMsg(`✓ Purchase Order ${detailPO.poNumber} resubmitted for Manager approval.`)
      closeDetail()
      fetchPOs()
    } catch (err) {
      setResubmitError(err?.response?.data?.detail || 'Failed to resubmit purchase order.')
    } finally {
      setResubmitting(false)
    }
  }

  const fmtCurrency = (amt) => `₹${Number(amt || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
  const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'

  const rejectedCount = pos.filter(p => p.status === 'rejected').length

  return (
    <PageShell
      breadcrumbItems={[{ label: 'Home', href: '/procurement/dashboard' }, { label: 'Purchase Orders' }]}
      title="Purchase Orders Registry"
      subtitle="Track generated purchase orders, monitor manager approval status, and resubmit rejected POs for re-approval."
      actions={
        <SecondaryButton onClick={fetchPOs}>
          <i className="bi bi-arrow-clockwise me-1"></i> Refresh List
        </SecondaryButton>
      }
    >
      {/* Success banner */}
      {successMsg && (
        <div className="alert alert-success alert-dismissible fade show d-flex align-items-center mb-4" role="alert">
          <i className="bi bi-check-circle-fill me-2 fs-5"></i>
          <div>{successMsg}</div>
          <button type="button" className="btn-close" onClick={() => setSuccessMsg(null)} />
        </div>
      )}

      {/* Rejected POs attention banner */}
      {rejectedCount > 0 && (
        <div className="alert alert-danger d-flex align-items-center mb-4 py-2" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2 fs-5 text-danger"></i>
          <div>
            <strong>{rejectedCount} Purchase Order{rejectedCount > 1 ? 's' : ''} rejected</strong> by the
            Manager and returned for revision. Review the rejection remarks and resubmit.
            <button
              className="btn btn-link btn-sm p-0 ms-2 text-danger fw-semibold"
              onClick={() => setStatusFilter('rejected')}
            >
              View rejected POs →
            </button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Total POs Raised" value={stats.total} icon={<ShoppingBag size={19} style={{ color: '#2563EB' }} />} tone="primary" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Pending Approval" value={stats.pending} icon={<Hourglass size={19} style={{ color: '#F59E0B' }} />} tone="warning" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Manager Approved" value={stats.approved} icon={<CheckCircle2 size={19} style={{ color: '#10B981' }} />} tone="success" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Rejected / Returned" value={stats.rejected} icon={<XCircle size={19} style={{ color: '#EF4444' }} />} tone="danger" />
        </div>
      </div>

      {/* Main Table */}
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
                style={{ width: '190px', height: '40px' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="pending_approval">Pending Approval</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="fulfilled">Fulfilled</option>
              </select>
            </FilterBar>
          </div>

          {loading ? (
            <div className="py-5 text-center"><LoadingSpinner label="Loading purchase orders..." /></div>
          ) : error ? (
            <div className="p-4 text-center text-danger">{error}</div>
          ) : pos.length === 0 ? (
            <div className="py-5 text-center text-muted">
              <i className="bi bi-bag-x fs-1 d-block mb-2 text-slate-300"></i>
              <h6 className="fw-semibold text-slate-700">No Purchase Orders Found</h6>
              <p className="text-xs text-slate-500 mb-0">No purchase orders match your active filters.</p>
            </div>
          ) : (
            <div className="table-responsive" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
              <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.875rem', minWidth: '1020px' }}>
                <thead
                  className="text-uppercase text-slate-600"
                  style={{ fontSize: '0.72rem', letterSpacing: '0.04em', background: '#f1f5f9', whiteSpace: 'nowrap' }}
                >
                  <tr>
                    <th className="ps-3 py-3" style={{ minWidth: '140px' }}>PO Number</th>
                    <th className="py-3" style={{ minWidth: '140px' }}>RFQ Reference</th>
                    <th className="py-3" style={{ minWidth: '180px' }}>Vendor Name</th>
                    <th className="text-end py-3" style={{ minWidth: '140px' }}>Total Amount</th>
                    <th className="py-3" style={{ minWidth: '140px' }}>Requested By</th>
                    <th className="py-3" style={{ minWidth: '140px' }}>Reviewed By</th>
                    <th className="py-3" style={{ minWidth: '130px' }}>Created Date</th>
                    <th className="py-3" style={{ minWidth: '130px' }}>Status</th>
                    <th className="text-center pe-3 py-3" style={{ minWidth: '160px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody style={{ whiteSpace: 'nowrap' }}>
                  {pos.map((po) => (
                    <tr
                      key={po.id}
                      className={
                        po.status === 'rejected'
                          ? 'table-danger-subtle'
                          : po.status === 'approved'
                          ? 'table-success-subtle'
                          : ''
                      }
                    >
                      <td className="ps-3">
                        <button
                          className="btn btn-link p-0 fw-bold text-slate-800 text-decoration-none"
                          onClick={() => openDetail(po)}
                        >
                          {po.poNumber}
                        </button>
                      </td>
                      <td className="text-slate-600">{po.rfqId || '—'}</td>
                      <td className="fw-semibold" style={{ color: '#2563eb' }}>{po.supplierName}</td>
                      <td className="text-end fw-bold font-mono text-slate-900">{fmtCurrency(po.grandTotal)}</td>
                      <td className="text-slate-500 small">{po.created_by_username || '—'}</td>
                      <td className="text-slate-500 small">{po.approved_by_username || '—'}</td>
                      <td className="text-slate-400 small">{fmtDate(po.orderDate)}</td>
                      <td><StatusBadge status={po.status} /></td>
                      <td className="text-center pe-3">
                        <div className="d-flex justify-content-center gap-1">
                          <button
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => openDetail(po)}
                          >
                            View
                          </button>
                          {po.status === 'rejected' && (
                            <button
                              className="btn btn-sm btn-warning fw-semibold d-inline-flex align-items-center gap-1"
                              onClick={() => openDetail(po, true)}
                            >
                              <i className="bi bi-pencil"></i> Edit &amp; Resubmit
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── PO Detail / Edit Offcanvas ────────────────────────────────── */}
      {detailPO && (
        <>
          <div
            className="offcanvas-backdrop fade show"
            style={{ zIndex: 1040 }}
            onClick={closeDetail}
          />
          <div
            className="offcanvas offcanvas-end show"
            tabIndex="-1"
            style={{ width: 520, zIndex: 1045 }}
            aria-label="PO Details"
          >
            <div
              className="offcanvas-header text-white"
              style={{
                background: detailPO.status === 'rejected'
                  ? 'linear-gradient(135deg,#dc2626 0%,#b91c1c 100%)'
                  : 'linear-gradient(135deg,#1e293b 0%,#334155 100%)',
              }}
            >
              <h5 className="offcanvas-title fw-bold">
                <i className="bi bi-file-earmark-text me-2"></i>
                {detailPO.poNumber}
                {detailPO.status === 'rejected' && (
                  <span className="badge bg-danger ms-2 small">Returned for Revision</span>
                )}
              </h5>
              <button
                type="button"
                className="btn-close btn-close-white"
                onClick={closeDetail}
                disabled={resubmitting}
              />
            </div>
            <div className="offcanvas-body p-4">
              {/* Status + badges */}
              <div className="mb-4 d-flex align-items-center gap-2 flex-wrap">
                <StatusBadge status={detailPO.status} />
              </div>

              <dl className="row g-2 mb-4" style={{ fontSize: '0.875rem' }}>
                <dt className="col-5 text-muted">PO Number</dt>
                <dd className="col-7 fw-bold">{detailPO.poNumber}</dd>

                <dt className="col-5 text-muted">RFQ Reference</dt>
                <dd className="col-7">{detailPO.rfqId || '—'}</dd>

                <dt className="col-5 text-muted">Vendor</dt>
                <dd className="col-7 fw-semibold">{detailPO.supplierName}</dd>

                <dt className="col-5 text-muted">Total Amount</dt>
                <dd className="col-7 fw-bold font-mono text-slate-900">{fmtCurrency(detailPO.grandTotal)}</dd>

                <dt className="col-5 text-muted">Requested By</dt>
                <dd className="col-7">{detailPO.created_by_username || '—'}</dd>

                <dt className="col-5 text-muted">Reviewed By</dt>
                <dd className="col-7">{detailPO.approved_by_username || '—'}</dd>

                <dt className="col-5 text-muted">Created</dt>
                <dd className="col-7">{fmtDate(detailPO.orderDate)}</dd>
              </dl>

              {/* ── Rejection Remarks (prominent) ─────────────────────── */}
              {detailPO.rejection_reason && (
                <div className="mb-4">
                  <div className="text-danger fw-bold small text-uppercase mb-2">
                    <i className="bi bi-exclamation-triangle-fill me-1"></i>
                    Manager Rejection Remarks
                  </div>
                  <div
                    className="bg-danger bg-opacity-10 rounded-3 p-3 border border-danger border-opacity-25 text-danger"
                    style={{ fontSize: '0.875rem', whiteSpace: 'pre-wrap' }}
                  >
                    {detailPO.rejection_reason}
                  </div>
                </div>
              )}

              {/* ── Edit & Resubmit section (rejected POs only) ────────── */}
              {detailPO.status === 'rejected' && (
                <div className="border-top pt-4 mt-2">
                  <h6 className="fw-bold text-slate-800 mb-3">
                    <i className="bi bi-pencil-square me-1 text-warning"></i>
                    {editMode ? 'Edit & Resubmit for Approval' : 'Resubmit for Approval'}
                  </h6>

                  {!editMode ? (
                    <>
                      <p className="text-muted small mb-3">
                        Address the manager's remarks above, then resubmit this PO for re-approval.
                        The quotation winner and RFQ are unaffected.
                      </p>
                      <button
                        className="btn btn-warning fw-semibold w-100"
                        onClick={() => setEditMode(true)}
                      >
                        <i className="bi bi-pencil me-1"></i> Edit Notes &amp; Resubmit
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="mb-3">
                        <label className="form-label fw-semibold small text-slate-700">
                          Updated Notes / Justification
                        </label>
                        <textarea
                          className="form-control"
                          rows={5}
                          placeholder="Add updated notes addressing the manager's remarks..."
                          value={resubmitNotes}
                          onChange={(e) => setResubmitNotes(e.target.value)}
                          disabled={resubmitting}
                          maxLength={2000}
                        />
                        <div className="text-muted text-xs mt-1">{resubmitNotes.length}/2000</div>
                      </div>

                      {resubmitError && (
                        <div className="alert alert-danger py-2 text-sm mb-3">
                          <i className="bi bi-exclamation-triangle-fill me-1"></i>
                          {resubmitError}
                        </div>
                      )}

                      <div className="alert alert-info py-2 text-xs mb-3">
                        <i className="bi bi-info-circle-fill me-1"></i>
                        Resubmitting will reset the status to <strong>Pending Approval</strong> and
                        clear the rejection remarks. The Manager will review it again.
                      </div>

                      <div className="d-flex gap-2">
                        <button
                          className="btn btn-outline-secondary flex-fill"
                          onClick={() => setEditMode(false)}
                          disabled={resubmitting}
                        >
                          Cancel
                        </button>
                        <button
                          className="btn btn-success fw-bold flex-fill"
                          onClick={handleResubmit}
                          disabled={resubmitting}
                        >
                          {resubmitting ? (
                            <><span className="spinner-border spinner-border-sm me-1" role="status" /> Resubmitting…</>
                          ) : (
                            <><i className="bi bi-send me-1"></i> Resubmit for Approval</>
                          )}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Officer notes (read-only for non-rejected) */}
              {detailPO.status !== 'rejected' && detailPO.notes && (
                <div className="mb-4">
                  <div className="text-muted small fw-semibold text-uppercase mb-1">Notes</div>
                  <div
                    className="bg-light rounded p-3 border"
                    style={{ fontSize: '0.85rem', whiteSpace: 'pre-wrap' }}
                  >
                    {detailPO.notes}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </PageShell>
  )
}
