/**
 * QuotationComparisonModal.jsx
 *
 * A full-screen modal that:
 *  - Fetches submitted quotations for a given RFQ via the dedicated comparison endpoint
 *  - Shows them in a side-by-side comparison table
 *  - Lets the Procurement Officer select exactly one winner
 *  - Displays a locked state when a winner is already finalised
 *  - Handles all edge cases: no quotations, single quotation, already-selected winner
 *
 * Props:
 *   rfqId        {number|string}  — numeric DB id of the RFQ
 *   rfqNumber    {string}         — display label e.g. "RFQ-2026-0001"
 *   rfqTitle     {string}
 *   onClose      {function}       — called when modal is dismissed
 *   onWinnerSelected {function}   — called after a winner is successfully selected
 */

import { useState, useEffect, useCallback } from 'react'
import apiClient from '../../api/apiClient'

const fmtCurrency = (amt) =>
  `₹${Number(amt || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`

const fmtDate = (iso) => {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-IN', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}

function StatusPill({ status }) {
  const map = {
    submitted:    'bg-warning text-dark',
    under_review: 'bg-info text-white',
    selected:     'bg-success text-white',
    accepted:     'bg-success text-white',
    rejected:     'bg-danger text-white',
    draft:        'bg-secondary text-white',
  }
  const cls = map[status] || 'bg-light text-dark'
  const label = {
    submitted:    'Submitted',
    under_review: 'Under Review',
    selected:     '🏆 Winner',
    accepted:     '🏆 Winner',
    rejected:     'Rejected',
    draft:        'Draft',
  }[status] || status
  return <span className={`badge px-2 py-1 ${cls}`}>{label}</span>
}

export default function QuotationComparisonModal({
  rfqId,
  rfqNumber,
  rfqTitle,
  onClose,
  onWinnerSelected,
}) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [comparisonData, setComparisonData] = useState(null)

  // Winner selection
  const [pendingWinner, setPendingWinner] = useState(null)   // quotation object awaiting confirm
  const [selecting, setSelecting] = useState(false)
  const [successMsg, setSuccessMsg] = useState(null)

  const fetchComparison = useCallback(async () => {
    setLoading(true)
    setError(null)
    setSuccessMsg(null)
    try {
      const res = await apiClient.get(`/dashboard/rfqs/${rfqId}/compare-quotations/`)
      setComparisonData(res.data)
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to load quotation comparison data.')
    } finally {
      setLoading(false)
    }
  }, [rfqId])

  useEffect(() => {
    fetchComparison()
  }, [fetchComparison])

  const handleConfirmWinner = async () => {
    if (!pendingWinner) return
    setSelecting(true)
    try {
      const res = await apiClient.post(`/dashboard/quotations/${pendingWinner.id}/select-winner/`)
      setSuccessMsg(res.data.detail || 'Winner selected successfully!')
      setPendingWinner(null)
      await fetchComparison()          // refresh comparison data
      if (onWinnerSelected) onWinnerSelected(res.data)
    } catch (err) {
      alert(err?.response?.data?.detail || 'Failed to select winning quotation.')
    } finally {
      setSelecting(false)
    }
  }

  const quotations = comparisonData?.quotations || []
  const rfqInfo = comparisonData?.rfq || {}
  const winnerSelected = comparisonData?.winner_selected || false
  const submittedCount = comparisonData?.submitted_count || 0

  // Only submitted/under_review quotations are eligible for selection
  const eligibleQuotes = quotations.filter(
    (q) => q.status === 'submitted' || q.status === 'under_review'
  )

  return (
    <>
      {/* Backdrop */}
      <div
        className="modal-backdrop fade show"
        style={{ zIndex: 1050 }}
        onClick={!selecting ? onClose : undefined}
      />

      {/* Modal */}
      <div
        className="modal fade show d-block"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="compareModalTitle"
        style={{ zIndex: 1055 }}
      >
        <div
          className="modal-dialog modal-fullscreen-lg-down modal-xl modal-dialog-scrollable"
          role="document"
        >
          <div className="modal-content border-0 shadow-xl" style={{ borderRadius: '1rem' }}>
            {/* ── Header ──────────────────────────────────────────────── */}
            <div
              className="modal-header text-white d-flex align-items-center"
              style={{ background: 'linear-gradient(135deg,#1e293b 0%,#334155 100%)', borderRadius: '1rem 1rem 0 0' }}
            >
              <div>
                <h5 className="modal-title fw-bold mb-0" id="compareModalTitle">
                  <i className="bi bi-bar-chart-line me-2 text-warning"></i>
                  Quotation Comparison
                </h5>
                <p className="mb-0 opacity-75" style={{ fontSize: '0.8rem' }}>
                  {rfqNumber} — {rfqTitle}
                </p>
              </div>
              <div className="ms-auto d-flex align-items-center gap-3">
                {!loading && rfqInfo.status && (
                  <span
                    className="badge border"
                    style={{
                      background: winnerSelected ? '#16a34a22' : '#f59e0b22',
                      color: winnerSelected ? '#16a34a' : '#b45309',
                      border: winnerSelected ? '1px solid #16a34a55' : '1px solid #f59e0b55',
                      fontSize: '0.72rem',
                      letterSpacing: '0.05em',
                    }}
                  >
                    RFQ: {rfqInfo.status?.toUpperCase()}
                  </span>
                )}
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  aria-label="Close comparison"
                  onClick={onClose}
                  disabled={selecting}
                />
              </div>
            </div>

            {/* ── Body ────────────────────────────────────────────────── */}
            <div className="modal-body p-0">
              {/* Success banner */}
              {successMsg && (
                <div className="alert alert-success alert-dismissible fade show m-3 mb-0" role="alert">
                  <i className="bi bi-check-circle-fill me-2"></i>
                  {successMsg}
                  <button type="button" className="btn-close" onClick={() => setSuccessMsg(null)} />
                </div>
              )}

              {/* Winner-locked banner */}
              {!loading && winnerSelected && (
                <div className="alert alert-success d-flex align-items-center m-3 mb-0 py-2" role="status">
                  <i className="bi bi-trophy-fill me-2 fs-5 text-success"></i>
                  <div>
                    <strong>Winner finalised</strong> — {comparisonData.winner_vendor_name}.
                    {' '}The winning quotation is highlighted below. To change the winner, the selection must be reset first.
                  </div>
                </div>
              )}

              {loading ? (
                <div className="py-5 text-center">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading…</span>
                  </div>
                  <p className="mt-3 text-muted">Loading quotation comparison data…</p>
                </div>
              ) : error ? (
                <div className="p-4 text-center">
                  <i className="bi bi-exclamation-triangle-fill text-danger fs-2 d-block mb-2"></i>
                  <p className="text-danger">{error}</p>
                  <button className="btn btn-outline-primary btn-sm" onClick={fetchComparison}>
                    Retry
                  </button>
                </div>
              ) : quotations.length === 0 ? (
                /* ── No quotations at all ─────────────────────────────── */
                <div className="py-5 text-center px-4">
                  <i className="bi bi-file-earmark-x fs-1 text-slate-300 d-block mb-3"></i>
                  <h6 className="fw-bold text-slate-700">No Submitted Quotations Yet</h6>
                  <p className="text-muted mb-0" style={{ maxWidth: 420, margin: '0 auto' }}>
                    None of the assigned vendors have submitted a quotation for{' '}
                    <strong>{rfqNumber}</strong> yet. Winner selection is disabled until at least one
                    vendor submits a bid.
                  </p>
                </div>
              ) : (
                /* ── Comparison table ─────────────────────────────────── */
                <>
                  {/* Summary strip */}
                  <div
                    className="px-4 py-3 d-flex flex-wrap gap-3 align-items-center border-bottom"
                    style={{ background: '#f8fafc' }}
                  >
                    <div className="text-xs text-muted">
                      <span className="fw-bold text-slate-800">{quotations.length}</span> total bid{quotations.length !== 1 ? 's' : ''}
                      {' '}&nbsp;·&nbsp;{' '}
                      <span className="fw-bold text-warning">{submittedCount}</span> eligible for selection
                    </div>
                    {eligibleQuotes.length === 0 && !winnerSelected && (
                      <span className="badge bg-danger-subtle text-danger border border-danger-subtle">
                        No eligible quotations — winner selection disabled
                      </span>
                    )}
                    <button
                      className="btn btn-outline-secondary btn-sm ms-auto"
                      onClick={fetchComparison}
                      disabled={loading}
                    >
                      <i className="bi bi-arrow-clockwise me-1"></i> Refresh
                    </button>
                  </div>

                  <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.875rem' }}>
                      <thead
                        className="text-uppercase text-slate-600"
                        style={{ fontSize: '0.72rem', letterSpacing: '0.05em', background: '#f1f5f9' }}
                      >
                        <tr>
                          <th className="ps-4 py-3">Vendor Name</th>
                          <th className="py-3">Company</th>
                          <th className="text-end py-3">Quoted Price</th>
                          <th className="text-center py-3">Qty</th>
                          <th className="text-end py-3">Total Price</th>
                          <th className="py-3">Delivery Time</th>
                          <th className="py-3">Warranty</th>
                          <th className="py-3">Remarks / Notes</th>
                          <th className="py-3">Submission Date</th>
                          <th className="py-3">Status</th>
                          <th className="text-center pe-4 py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {quotations.map((q) => {
                          const isWinner = q.status === 'selected' || q.status === 'accepted'
                          const isRejected = q.status === 'rejected'
                          const isEligible = q.status === 'submitted' || q.status === 'under_review'

                          return (
                            <tr
                              key={q.id}
                              className={
                                isWinner
                                  ? 'table-success'
                                  : isRejected
                                  ? 'table-light opacity-60'
                                  : ''
                              }
                            >
                              {/* Vendor Name (username) */}
                              <td className="ps-4 fw-semibold text-slate-800">
                                {q.vendor_username || '—'}
                              </td>

                              {/* Company Name */}
                              <td className="text-brand-700 fw-bold">
                                {q.vendor_name || '—'}
                              </td>

                              {/* Unit Price */}
                              <td className="text-end font-mono">
                                {fmtCurrency(q.unit_price)}
                              </td>

                              {/* Quantity */}
                              <td className="text-center font-mono">{q.quantity}</td>

                              {/* Total Price */}
                              <td className="text-end fw-bold font-mono text-slate-900">
                                {fmtCurrency(q.total_price)}
                              </td>

                              {/* Delivery Time */}
                              <td>{q.delivery_time || '—'}</td>

                              {/* Warranty */}
                              <td>{q.warranty || '—'}</td>

                              {/* Notes / Remarks */}
                              <td
                                className="text-muted"
                                style={{ maxWidth: 200, whiteSpace: 'normal', wordBreak: 'break-word' }}
                              >
                                {q.notes || '—'}
                              </td>

                              {/* Submission Date */}
                              <td className="text-xs text-slate-500">
                                {fmtDate(q.submitted_at || q.created_at)}
                              </td>

                              {/* Status */}
                              <td>
                                <StatusPill status={q.status} />
                              </td>

                              {/* Action */}
                              <td className="text-center pe-4">
                                {isWinner ? (
                                  <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1 fw-semibold">
                                    <i className="bi bi-trophy-fill me-1"></i> Selected
                                  </span>
                                ) : isRejected ? (
                                  <span className="text-muted small">—</span>
                                ) : isEligible ? (
                                  <button
                                    className="btn btn-sm btn-primary fw-semibold px-3 shadow-sm"
                                    disabled={winnerSelected || selecting}
                                    title={
                                      winnerSelected
                                        ? 'A winner has already been selected for this RFQ'
                                        : 'Select this quotation as winner'
                                    }
                                    onClick={() => setPendingWinner(q)}
                                  >
                                    Select Winner
                                  </button>
                                ) : (
                                  <span className="text-muted small">—</span>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            {/* ── Footer ──────────────────────────────────────────────── */}
            <div className="modal-footer bg-light border-top d-flex justify-content-between align-items-center">
              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                <i className="bi bi-info-circle me-1"></i>
                Only <strong>submitted</strong> quotations are eligible for winner selection.
                {winnerSelected && ' Winner is finalised — no further changes allowed.'}
              </div>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={onClose}
                disabled={selecting}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Winner Confirmation Modal ────────────────────────────────── */}
      {pendingWinner && (
        <>
          <div className="modal-backdrop fade show" style={{ zIndex: 1070 }} />
          <div className="modal fade show d-block" tabIndex="-1" style={{ zIndex: 1075 }}>
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow-lg">
                <div
                  className="modal-header text-white"
                  style={{ background: 'linear-gradient(135deg,#1e293b 0%,#334155 100%)' }}
                >
                  <h5 className="modal-title fw-bold">
                    <i className="bi bi-trophy-fill me-2 text-warning"></i>
                    Confirm Winner Selection
                  </h5>
                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    onClick={() => setPendingWinner(null)}
                    disabled={selecting}
                  />
                </div>

                <div className="modal-body p-4">
                  <p className="text-slate-700 mb-3">
                    You are about to select{' '}
                    <strong>{pendingWinner.vendor_name}</strong>'s quotation as the winning bid for{' '}
                    <strong>{rfqNumber}</strong>.
                  </p>

                  <div className="bg-light p-3 rounded border mb-3">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted small">Winning Vendor</span>
                      <strong>{pendingWinner.vendor_name}</strong>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted small">Total Price</span>
                      <strong className="text-success font-mono">
                        {fmtCurrency(pendingWinner.total_price)}
                      </strong>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span className="text-muted small">Delivery Time</span>
                      <span>{pendingWinner.delivery_time || '—'}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted small">Warranty</span>
                      <span>{pendingWinner.warranty || '—'}</span>
                    </div>
                  </div>

                  <div className="alert alert-warning text-xs mb-0 py-2">
                    <i className="bi bi-exclamation-triangle-fill me-1"></i>
                    <strong>This action will:</strong>
                    <ul className="mb-0 mt-1 ps-3">
                      <li>Mark this quotation as <strong>Selected (Winner)</strong></li>
                      <li>Mark all other quotations for this RFQ as <strong>Rejected</strong></li>
                      <li>Advance the RFQ status to <strong>APPROVED</strong></li>
                    </ul>
                  </div>
                </div>

                <div className="modal-footer bg-light">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setPendingWinner(null)}
                    disabled={selecting}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-success btn-sm fw-bold px-4"
                    onClick={handleConfirmWinner}
                    disabled={selecting}
                  >
                    {selecting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-1" role="status" />
                        Processing…
                      </>
                    ) : (
                      <>
                        <i className="bi bi-trophy-fill me-1"></i> Confirm Winner
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  )
}
