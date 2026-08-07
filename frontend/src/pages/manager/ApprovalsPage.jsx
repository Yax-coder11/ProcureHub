/**
 * ApprovalsPage.jsx  —  Manager: Purchase Order Approval Queue
 *
 * Flow:
 *   Procurement Officer creates PO → status: pending_approval
 *   Manager reviews here:
 *     • Approve  → status: approved  (vendor workflow continues as-is)
 *     • Reject   → status: rejected + mandatory rejection_reason
 *                  RFQ/quotation winner untouched; Officer edits & resubmits
 *
 * Does NOT affect RFQ status, quotation winner, invoices, or payments.
 */

import { useState, useEffect, useCallback } from 'react'
import PageShell from '../../components/ui/PageShell'
import StatusBadge from '../../components/ui/StatusBadge'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import StatCard from '../../components/ui/StatCard'
import SearchBar from '../../components/ui/SearchBar'
import FilterBar from '../../components/ui/FilterBar'
import { SecondaryButton } from '../../components/ui/Buttons'
import { purchaseOrderService } from '../../services/purchaseOrderService'
import { Hourglass as HourglassSplit, CheckCircle, XCircle } from 'lucide-react'

export default function ApprovalsPage() {
  const [pos, setPos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)

  // Stats
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0 })

  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('pending_approval')

  // Detail drawer
  const [detailPO, setDetailPO] = useState(null)

  // Approve state
  const [approvingId, setApprovingId] = useState(null)

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState(null)   // po object
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')
  const [rejecting, setRejecting] = useState(false)

  const fetchPOs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await purchaseOrderService.getPurchaseOrders({
        status: statusFilter,
        pageSize: 200,
      })
      const rows = result.rows || []
      setPos(rows)

      // Always fetch all-statuses for stats
      const all = await purchaseOrderService.getPurchaseOrders({ pageSize: 500 })
      const allRows = all.rows || []
      setStats({
        pending: allRows.filter(p => p.status === 'pending_approval').length,
        approved: allRows.filter(p => p.status === 'approved' || p.status === 'fulfilled').length,
        rejected: allRows.filter(p => p.status === 'rejected').length,
      })
    } catch (err) {
      setError('Failed to load purchase orders.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => { fetchPOs() }, [fetchPOs])

  const filteredPOs = pos.filter((po) => {
    if (!searchTerm.trim()) return true
    const term = searchTerm.toLowerCase().trim()
    const poNum = String(po.poNumber || po.id || '').toLowerCase()
    const rfqRef = String(po.rfqId || po.rfqTitle || '').toLowerCase()
    const supplierName = String(po.supplierName || '').toLowerCase()
    const reqBy = String(po.created_by_username || '').toLowerCase()
    const status = String(po.status || '').toLowerCase()
    const notes = String(po.notes || '').toLowerCase()
    const amount = String(po.grandTotal || '').toLowerCase()

    return (
      poNum.includes(term) ||
      rfqRef.includes(term) ||
      supplierName.includes(term) ||
      reqBy.includes(term) ||
      status.includes(term) ||
      notes.includes(term) ||
      amount.includes(term)
    )
  })

  // ── Approve ──────────────────────────────────────────────────────────
  const handleApprove = async (po) => {
    setSuccessMsg(null)
    setApprovingId(po.rawId || po.id)
    try {
      await purchaseOrderService.approvePurchaseOrder(po.rawId || po.id)
      setSuccessMsg(`✓ Purchase Order ${po.poNumber} approved. Vendor can now proceed.`)
      if (detailPO?.id === po.id) setDetailPO(null)
      fetchPOs()
    } catch (err) {
      alert(err?.response?.data?.detail || 'Failed to approve purchase order.')
    } finally {
      setApprovingId(null)
    }
  }

  // ── Reject (open modal) ───────────────────────────────────────────────
  const openRejectModal = (po) => {
    setRejectTarget(po)
    setRejectReason('')
    setRejectError('')
  }

  const handleRejectConfirm = async () => {
    if (!rejectReason.trim()) {
      setRejectError('Rejection reason is required. Please explain why this PO is being returned.')
      return
    }
    setRejecting(true)
    setRejectError('')
    try {
      await purchaseOrderService.rejectPurchaseOrder(
        rejectTarget.rawId || rejectTarget.id,
        rejectReason.trim()
      )
      setSuccessMsg(`✗ Purchase Order ${rejectTarget.poNumber} rejected. Procurement Officer has been notified to revise and resubmit.`)
      setRejectTarget(null)
      setRejectReason('')
      if (detailPO?.id === rejectTarget.id) setDetailPO(null)
      fetchPOs()
    } catch (err) {
      setRejectError(err?.response?.data?.detail || 'Failed to reject purchase order.')
    } finally {
      setRejecting(false)
    }
  }

  const fmtCurrency = (amt) => `₹${Number(amt || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
  const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'

  return (
    <PageShell
      breadcrumbItems={[{ label: 'Home', href: '/manager/dashboard' }, { label: 'Approvals' }]}
      title="Manager Approval Queue"
      subtitle="Review purchase orders raised by procurement officers. Approve to release to vendor, or reject with mandatory remarks for revision."
      actions={
        <SecondaryButton onClick={fetchPOs}>
          <i className="bi bi-arrow-clockwise me-1"></i> Refresh Queue
        </SecondaryButton>
      }
    >
      {/* Success / action banner */}
      {successMsg && (
        <div className="alert alert-success alert-dismissible fade show d-flex align-items-center mb-4" role="alert">
          <i className="bi bi-check-circle-fill me-2 fs-5"></i>
          <div>{successMsg}</div>
          <button type="button" className="btn-close" onClick={() => setSuccessMsg(null)} />
        </div>
      )}

      {/* Stats */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-4">
          <StatCard title="Pending Approval" value={stats.pending} icon={<HourglassSplit size={26} />} tone="warning" />
        </div>
        <div className="col-12 col-sm-4">
          <StatCard title="Approved" value={stats.approved} icon={<CheckCircle size={26} />} tone="success" />
        </div>
        <div className="col-12 col-sm-4">
          <StatCard title="Rejected / Returned" value={stats.rejected} icon={<XCircle size={26} />} tone="danger" />
        </div>
      </div>

      {/* Main Table */}
      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body">
          <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
            <h5 className="fw-semibold mb-0">Purchase Orders</h5>
            <FilterBar>
              <SearchBar
                placeholder="Search PO #, Vendor, RFQ..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <select
                className="form-select select-field"
                style={{ width: '190px', height: '40px' }}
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
            <div className="py-5 text-center"><LoadingSpinner label="Loading approvals queue..." /></div>
          ) : error ? (
            <div className="p-4 text-center text-danger">{error}</div>
          ) : filteredPOs.length === 0 ? (
            <div className="py-5 text-center text-muted">
              <i className="bi bi-search fs-1 d-block mb-2 text-slate-300"></i>
              <h6 className="fw-semibold text-slate-700">
                {searchTerm.trim()
                  ? 'No matching records found'
                  : statusFilter === 'pending_approval'
                  ? 'No Pending Approvals'
                  : 'No Records Found'}
              </h6>
              <p className="text-xs text-slate-500 mb-0">
                {searchTerm.trim()
                  ? `No purchase order approvals match "${searchTerm}". Try clearing your search query.`
                  : statusFilter === 'pending_approval'
                  ? 'All purchase orders have been processed.'
                  : 'No purchase orders match the selected filter.'}
              </p>
            </div>
          ) : (
            <div className="table-responsive overflow-x-auto w-full">
              <table className="table table-hover align-middle mb-0 min-w-max w-full" style={{ minWidth: '1000px', fontSize: '0.875rem' }}>
                <thead
                  className="text-uppercase text-slate-600"
                  style={{ fontSize: '0.72rem', letterSpacing: '0.04em', background: '#f1f5f9' }}
                >
                  <tr>
                    <th className="ps-3 py-3 whitespace-nowrap">PO Number</th>
                    <th className="py-3 whitespace-nowrap">RFQ Reference</th>
                    <th className="py-3 whitespace-nowrap">Vendor Name</th>
                    <th className="text-end py-3 whitespace-nowrap">Total Amount</th>
                    <th className="py-3 whitespace-nowrap">Requested By</th>
                    <th className="py-3 whitespace-nowrap">Created Date</th>
                    <th className="py-3 whitespace-nowrap">Notes</th>
                    <th className="py-3 whitespace-nowrap">Status</th>
                    <th className="text-center pe-3 py-3 whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPOs.map((po) => (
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
                          onClick={() => setDetailPO(po)}
                        >
                          {po.poNumber}
                        </button>
                      </td>
                      <td className="text-slate-600">{po.rfqId || '—'}</td>
                      <td className="fw-semibold" style={{ color: '#2563eb' }}>{po.supplierName}</td>
                      <td className="text-end fw-bold font-mono text-slate-900">{fmtCurrency(po.grandTotal)}</td>
                      <td className="text-slate-500 small">{po.created_by_username || '—'}</td>
                      <td className="text-slate-400 small">{fmtDate(po.orderDate)}</td>
                      <td
                        className="text-muted small"
                        style={{ maxWidth: 180, whiteSpace: 'normal', wordBreak: 'break-word' }}
                      >
                        {po.notes || '—'}
                      </td>
                      <td><StatusBadge status={po.status} /></td>
                      <td className="text-center pe-3">
                        {po.status === 'pending_approval' ? (
                          <div className="d-flex justify-content-center gap-2">
                            <button
                              className="btn btn-sm btn-success fw-semibold px-3 shadow-sm d-inline-flex align-items-center gap-1"
                              disabled={approvingId === (po.rawId || po.id)}
                              onClick={() => handleApprove(po)}
                            >
                              {approvingId === (po.rawId || po.id) ? (
                                <><span className="spinner-border spinner-border-sm" role="status" /> Approving…</>
                              ) : (
                                <><i className="bi bi-check-circle"></i> Approve</>
                              )}
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger fw-semibold px-3 d-inline-flex align-items-center gap-1"
                              onClick={() => openRejectModal(po)}
                            >
                              <i className="bi bi-x-circle"></i> Reject
                            </button>
                          </div>
                        ) : po.status === 'rejected' ? (
                          <button
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => setDetailPO(po)}
                          >
                            View Remarks
                          </button>
                        ) : (
                          <span className="text-slate-400 small">Processed</span>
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

      {/* ── PO Detail Drawer ──────────────────────────────────────────── */}
      {detailPO && (
        <>
          <div
            className="offcanvas-backdrop fade show"
            style={{ zIndex: 1040 }}
            onClick={() => setDetailPO(null)}
          />
          <div
            className="offcanvas offcanvas-end show"
            tabIndex="-1"
            style={{ width: 480, zIndex: 1045 }}
            aria-label="PO Details"
          >
            <div
              className="offcanvas-header text-white"
              style={{ background: 'linear-gradient(135deg,#1e293b 0%,#334155 100%)' }}
            >
              <h5 className="offcanvas-title fw-bold">
                <i className="bi bi-file-earmark-text me-2"></i>
                {detailPO.poNumber}
              </h5>
              <button
                type="button"
                className="btn-close btn-close-white"
                onClick={() => setDetailPO(null)}
              />
            </div>
            <div className="offcanvas-body p-4">
              {/* Status */}
              <div className="mb-4 d-flex align-items-center gap-2">
                <StatusBadge status={detailPO.status} />
                {detailPO.status === 'rejected' && (
                  <span className="badge bg-danger-subtle text-danger border border-danger-subtle small">
                    Returned for Revision
                  </span>
                )}
              </div>

              <dl className="row g-2 mb-4" style={{ fontSize: '0.875rem' }}>
                <dt className="col-5 text-muted">PO Number</dt>
                <dd className="col-7 fw-bold text-slate-800">{detailPO.poNumber}</dd>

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

                <dt className="col-5 text-muted">Created Date</dt>
                <dd className="col-7">{fmtDate(detailPO.orderDate)}</dd>
              </dl>

              {/* Officer Notes */}
              {detailPO.notes && (
                <div className="mb-4">
                  <div className="text-muted small fw-semibold text-uppercase mb-1">
                    Officer Notes
                  </div>
                  <div
                    className="bg-light rounded p-3 border text-slate-700"
                    style={{ fontSize: '0.85rem', whiteSpace: 'pre-wrap' }}
                  >
                    {detailPO.notes}
                  </div>
                </div>
              )}

              {/* Rejection Reason */}
              {detailPO.rejection_reason && (
                <div className="mb-4">
                  <div className="text-danger small fw-semibold text-uppercase mb-1">
                    <i className="bi bi-exclamation-triangle-fill me-1"></i>
                    Manager Rejection Remarks
                  </div>
                  <div
                    className="bg-danger bg-opacity-10 rounded p-3 border border-danger border-opacity-25 text-danger"
                    style={{ fontSize: '0.85rem', whiteSpace: 'pre-wrap' }}
                  >
                    {detailPO.rejection_reason}
                  </div>
                </div>
              )}

              {/* Action buttons inside drawer */}
              {detailPO.status === 'pending_approval' && (
                <div className="d-flex gap-2 mt-4">
                  <button
                    className="btn btn-success fw-semibold flex-fill"
                    disabled={approvingId === (detailPO.rawId || detailPO.id)}
                    onClick={() => handleApprove(detailPO)}
                  >
                    <i className="bi bi-check-circle me-1"></i> Approve PO
                  </button>
                  <button
                    className="btn btn-outline-danger fw-semibold flex-fill"
                    onClick={() => { setDetailPO(null); openRejectModal(detailPO) }}
                  >
                    <i className="bi bi-x-circle me-1"></i> Reject PO
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ── Reject Confirmation Modal ─────────────────────────────────── */}
      {rejectTarget && (
        <>
          <div className="modal-backdrop fade show" style={{ zIndex: 1055 }} />
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            aria-modal="true"
            style={{ zIndex: 1060 }}
          >
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow-lg">
                <div
                  className="modal-header text-white"
                  style={{ background: 'linear-gradient(135deg,#dc2626 0%,#b91c1c 100%)' }}
                >
                  <h5 className="modal-title fw-bold">
                    <i className="bi bi-x-circle-fill me-2"></i>
                    Reject Purchase Order
                  </h5>
                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    onClick={() => setRejectTarget(null)}
                    disabled={rejecting}
                  />
                </div>

                <div className="modal-body p-4">
                  {/* PO summary */}
                  <div className="bg-light rounded p-3 border mb-4">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted small">PO Number</span>
                      <strong className="text-slate-800">{rejectTarget.poNumber}</strong>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted small">Vendor</span>
                      <strong>{rejectTarget.supplierName}</strong>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted small">Total Amount</span>
                      <strong className="font-mono">{fmtCurrency(rejectTarget.grandTotal)}</strong>
                    </div>
                  </div>

                  {/* What rejection does */}
                  <div className="alert alert-warning py-2 mb-4 text-xs">
                    <i className="bi bi-info-circle-fill me-1"></i>
                    <strong>What this does:</strong>
                    <ul className="mb-0 mt-1 ps-3">
                      <li>PO status → <strong>Rejected</strong></li>
                      <li>Procurement Officer can edit and resubmit the PO</li>
                      <li>RFQ, quotation winner, invoices, and payments are <strong>not affected</strong></li>
                    </ul>
                  </div>

                  {/* Rejection reason input — mandatory */}
                  <div className="mb-2">
                    <label className="form-label fw-semibold small text-slate-700">
                      Rejection Remarks <span className="text-danger">*</span>
                    </label>
                    <textarea
                      className={`form-control ${rejectError ? 'is-invalid' : ''}`}
                      rows={4}
                      placeholder="Explain why this PO is being returned for revision (required)..."
                      value={rejectReason}
                      onChange={(e) => { setRejectReason(e.target.value); setRejectError('') }}
                      disabled={rejecting}
                      maxLength={1000}
                    />
                    {rejectError && <div className="invalid-feedback">{rejectError}</div>}
                    <div className="text-muted text-xs mt-1">
                      {rejectReason.length}/1000 characters
                    </div>
                  </div>
                </div>

                <div className="modal-footer bg-light">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setRejectTarget(null)}
                    disabled={rejecting}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm fw-bold px-4"
                    onClick={handleRejectConfirm}
                    disabled={rejecting || !rejectReason.trim()}
                  >
                    {rejecting ? (
                      <><span className="spinner-border spinner-border-sm me-1" role="status" /> Rejecting…</>
                    ) : (
                      <><i className="bi bi-x-circle me-1"></i> Confirm Rejection</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </PageShell>
  )
}
