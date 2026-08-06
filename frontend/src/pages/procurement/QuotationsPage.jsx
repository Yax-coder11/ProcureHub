/**
 * QuotationsPage.jsx  —  Procurement Officer: Quotation Comparison & Winner Selection
 *
 * Accessible at /procurement/quotations
 * Supports deep-link via ?rfq=<id> to pre-select a specific RFQ for comparison.
 *
 * Features:
 *  - Stats overview (total, pending, selected, rejected)
 *  - RFQ selector dropdown — filters the comparison table
 *  - Comparison table showing ONLY submitted quotations for the chosen RFQ
 *  - Winner selection with confirmation modal
 *  - Winner-lock: prevents selecting multiple winners or changing a finalised winner
 *  - "Generate PO" button for the winning quotation (unchanged workflow)
 *  - 100% database-driven — no hardcoded data
 */

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import SearchBar from '../../components/ui/SearchBar'
import PageShell from '../../components/ui/PageShell'
import StatusBadge from '../../components/ui/StatusBadge'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import StatCard from '../../components/ui/StatCard'
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons'
import { rfqService } from '../../services/rfqService'
import { quotationService } from '../../services/quotationService'
import { purchaseOrderService } from '../../services/purchaseOrderService'
import apiClient from '../../api/apiClient'
import { Clipboard, Hourglass, Trophy, XCircle } from 'lucide-react'

export default function QuotationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const renderQuotationStatus = (status) => {
    const lowerStatus = String(status || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    
    let IconComponent = Clipboard;
    let labelText = 'Pending';
    let badgeClass = 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20'; // Blue for Draft/Pending
    let iconColor = '#2563EB';

    if (lowerStatus.includes('hourglass') || lowerStatus === 'underreview' || lowerStatus === 'submitted') {
      IconComponent = Hourglass;
      labelText = 'In Review';
      badgeClass = 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20'; // Amber for In Review
      iconColor = '#D97706';
    } else if (lowerStatus.includes('trophy') || lowerStatus === 'accepted' || lowerStatus === 'selected') {
      IconComponent = Trophy;
      labelText = 'Winner';
      badgeClass = 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20'; // Green for Approved/Winner
      iconColor = '#15803D';
    } else if (lowerStatus.includes('xcircle') || lowerStatus === 'rejected') {
      IconComponent = XCircle;
      labelText = 'Rejected';
      badgeClass = 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20'; // Red for Rejected
      iconColor = '#E11D48';
    } else if (lowerStatus === 'draft') {
      IconComponent = Clipboard;
      labelText = 'Draft';
      badgeClass = 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20'; // Blue for Draft/Pending
      iconColor = '#2563EB';
    }

    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold ${badgeClass}`} style={{ verticalAlign: 'middle' }}>
        <IconComponent size={16} style={{ color: iconColor }} />
        <span>{labelText}</span>
      </span>
    );
  };

  const [rfqs, setRfqs] = useState([])
  // Pre-select from URL param ?rfq=<id>
  const [selectedRfqId, setSelectedRfqId] = useState(searchParams.get('rfq') || 'all')

  // Comparison data (from dedicated endpoint when an RFQ is selected)
  const [comparisonData, setComparisonData] = useState(null)  // { rfq, quotations, winner_selected, … }

  // All-quotations list (used when selectedRfqId === 'all')
  const [allQuotations, setAllQuotations] = useState([])

  // Search filter term
  const [searchTerm, setSearchTerm] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Winner selection state
  const [selectedQuoteForWinner, setSelectedQuoteForWinner] = useState(null)
  const [isSubmittingWinner, setIsSubmittingWinner] = useState(false)
  const [actionSuccessMsg, setActionSuccessMsg] = useState(null)

  // Stats
  const [stats, setStats] = useState({ total: 0, submitted: 0, accepted: 0, rejected: 0 })

  // Clear URL param after reading it once
  useEffect(() => {
    const rfqParam = searchParams.get('rfq')
    if (rfqParam) {
      setSelectedRfqId(rfqParam)
      setSearchParams({}, { replace: true })
    }
  }, [])   // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch all RFQs for the dropdown
  const fetchRfqs = useCallback(async () => {
    try {
      const data = await rfqService.getRfqs({ page_size: 200 })
      setRfqs(data.results || [])
    } catch (err) {
      console.error('Failed to fetch RFQ list:', err)
    }
  }, [])

  // Fetch comparison data (specific RFQ) or all quotations
  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      if (selectedRfqId && selectedRfqId !== 'all') {
        // Use the dedicated comparison endpoint — only submitted quotations
        const res = await apiClient.get(`/dashboard/rfqs/${selectedRfqId}/compare-quotations/`)
        setComparisonData(res.data)
        setAllQuotations([])

        const quotations = res.data.quotations || []
        setStats({
          total: quotations.length,
          submitted: quotations.filter(q => q.status === 'submitted' || q.status === 'under_review').length,
          accepted: quotations.filter(q => q.status === 'selected' || q.status === 'accepted').length,
          rejected: quotations.filter(q => q.status === 'rejected').length,
        })
      } else {
        // All quotations — global view
        setComparisonData(null)
        const response = await apiClient.get('/dashboard/quotations/', { params: { page_size: 200 } })
        const results = response.data.results || []
        setAllQuotations(results)
        setStats({
          total: results.length,
          submitted: results.filter(q => q.status === 'submitted' || q.status === 'under_review').length,
          accepted: results.filter(q => q.status === 'accepted' || q.status === 'selected').length,
          rejected: results.filter(q => q.status === 'rejected').length,
        })
      }
    } catch (err) {
      console.error('Failed to load quotations:', err)
      setError(err?.response?.data?.detail || 'Failed to load quotation data.')
    } finally {
      setLoading(false)
    }
  }, [selectedRfqId])

  useEffect(() => { fetchRfqs() }, [fetchRfqs])
  useEffect(() => { fetchData() }, [fetchData])

  // Handle winner selection
  const handleSelectWinnerConfirm = async () => {
    if (!selectedQuoteForWinner) return
    setIsSubmittingWinner(true)
    setActionSuccessMsg(null)
    try {
      const result = await quotationService.selectWinner(selectedQuoteForWinner.id)
      setActionSuccessMsg(result.detail || 'Winning quotation selected successfully!')
      setSelectedQuoteForWinner(null)
      fetchData()
      fetchRfqs()
    } catch (err) {
      alert(err?.response?.data?.detail || 'Failed to select winning quotation.')
    } finally {
      setIsSubmittingWinner(false)
    }
  }

  const fmtDate = (iso) => {
    if (!iso) return '—'
    return new Date(iso).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  const fmtCurrency = (amt) =>
    `₹${Number(amt || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`

  // Resolved display data
  const activeRfqDetail = rfqs.find(r => String(r.id) === String(selectedRfqId))

  // When a specific RFQ is selected, use the comparison endpoint's data (submitted only)
  const displayQuotations = selectedRfqId !== 'all' && comparisonData
    ? comparisonData.quotations
    : allQuotations

  const filteredQuotations = displayQuotations.filter((q) => {
    if (!searchTerm.trim()) return true
    const term = searchTerm.toLowerCase().trim()
    const rfqNum = String(q.rfq_number || (q.rfq ? `RFQ-${q.rfq}` : '') || '').toLowerCase()
    const rfqTitle = String(q.rfq_title || '').toLowerCase()
    const vendorUsername = String(q.vendor_username || '').toLowerCase()
    const vendorName = String(q.vendor_name || '').toLowerCase()
    const status = String(q.status || '').toLowerCase()
    const notes = String(q.notes || '').toLowerCase()
    const unitPrice = String(q.unit_price || '').toLowerCase()
    const totalPrice = String(q.total_price || '').toLowerCase()

    return (
      rfqNum.includes(term) ||
      rfqTitle.includes(term) ||
      vendorUsername.includes(term) ||
      vendorName.includes(term) ||
      status.includes(term) ||
      notes.includes(term) ||
      unitPrice.includes(term) ||
      totalPrice.includes(term)
    )
  })

  const winnerSelected = comparisonData?.winner_selected || false
  const submittedCount = comparisonData?.submitted_count ?? displayQuotations.filter(
    q => q.status === 'submitted' || q.status === 'under_review'
  ).length

  // Only submitted quotations are eligible for winner selection
  const canSelectWinner = (q) =>
    (q.status === 'submitted' || q.status === 'under_review') && !winnerSelected

  return (
    <PageShell
      breadcrumbItems={[
        { label: 'Home', href: '/procurement/dashboard' },
        { label: 'Quotation Comparison' },
      ]}
      title="Quotations & Bid Comparison"
      subtitle="Evaluate vendor proposals, compare pricing and delivery specs, and select the winning bid."
      actions={
        <SecondaryButton onClick={fetchData}>
          <i className="bi bi-arrow-clockwise me-1"></i> Refresh
        </SecondaryButton>
      }
    >
      {/* Success / action banner */}
      {actionSuccessMsg && (
        <div className="alert alert-success alert-dismissible fade show d-flex align-items-center mb-4" role="alert">
          <i className="bi bi-check-circle-fill me-2 fs-5"></i>
          <div>{actionSuccessMsg}</div>
          <button type="button" className="btn-close" onClick={() => setActionSuccessMsg(null)} />
        </div>
      )}

      {/* Stats */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Total Quotations" value={stats.total} icon={<Clipboard size={18} />} tone="primary" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Pending Review" value={stats.submitted} icon={<Hourglass size={18} />} tone="warning" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Selected Winners" value={stats.accepted} icon={<Trophy size={18} />} tone="success" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Rejected Proposals" value={stats.rejected} icon={<XCircle size={18} />} tone="danger" />
        </div>
      </div>

      {/* RFQ Selector & Search */}
      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body p-4">
          <div className="row align-items-center g-3">
            <div className="col-12 col-md-6 col-lg-5">
              <label className="form-label fw-bold small text-slate-700 mb-1">
                Filter / Compare by RFQ
              </label>
              <select
                className="form-select border-slate-300 rounded-lg"
                value={selectedRfqId}
                onChange={(e) => setSelectedRfqId(e.target.value)}
              >
                <option value="all">— All RFQs &amp; Submitted Bids —</option>
                {rfqs.map((rfq) => (
                  <option key={rfq.id} value={rfq.id}>
                    {rfq.rfq_number} — {rfq.title} ({rfq.status.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-6 col-lg-4">
              <label className="form-label fw-bold small text-slate-700 mb-1">
                Search Proposals
              </label>
              <SearchBar
                placeholder="Search RFQ, Vendor, Company, Status..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {activeRfqDetail && (
              <div className="col-12 col-lg-3 border-start ps-lg-4">
                <div className="d-flex align-items-center justify-content-between mb-1">
                  <span className="fw-bold text-slate-800">{activeRfqDetail.title}</span>
                  <StatusBadge status={activeRfqDetail.status} />
                </div>
                <div className="text-muted small">
                  Category: <strong>{activeRfqDetail.category}</strong>
                  {' · '}
                  Deadline: <strong className="text-danger">{fmtDate(activeRfqDetail.deadline)}</strong>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Winner-locked banner */}
      {!loading && winnerSelected && comparisonData && (
        <div className="alert alert-success d-flex align-items-center mb-4 py-2" role="status">
          <i className="bi bi-trophy-fill me-2 fs-5 text-success"></i>
          <div>
            <strong>Winner already finalised</strong> — {comparisonData.winner_vendor_name}.
            {' '}No further winner selection is possible for this RFQ unless the selection is reset.
          </div>
        </div>
      )}

      {/* No submitted quotations warning (RFQ selected but no eligible bids) */}
      {!loading && !error && selectedRfqId !== 'all' && comparisonData && submittedCount === 0 && !winnerSelected && (
        <div className="alert alert-warning d-flex align-items-center mb-4 py-2" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2 fs-5 text-warning"></i>
          <div>
            <strong>No submitted quotations yet</strong> for this RFQ.
            Winner selection is disabled until at least one vendor submits a bid.
          </div>
        </div>
      )}

      {/* Main Comparison Table */}
      <div className="card shadow-sm border-0 mb-4">
        <div className="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center">
          <h5 className="fw-bold text-slate-800 mb-0">
            {selectedRfqId === 'all'
              ? 'All Vendor Quotations'
              : `Bid Proposals for ${activeRfqDetail?.rfq_number || 'Selected RFQ'}`}
          </h5>
          <span className="badge bg-light text-dark border">
            {filteredQuotations.length} {filteredQuotations.length === 1 ? 'Proposal' : 'Proposals'}
          </span>
        </div>

        <div className="card-body p-0">
          {loading ? (
            <div className="py-5 text-center">
              <LoadingSpinner label="Loading comparison data…" />
            </div>
          ) : error ? (
            <div className="p-4 text-center text-danger">
              <i className="bi bi-exclamation-triangle-fill fs-2 d-block mb-2"></i>
              {error}
            </div>
          ) : filteredQuotations.length === 0 ? (
            <div className="py-5 text-center text-muted">
              <i className="bi bi-file-earmark-x fs-1 d-block mb-2 text-slate-300"></i>
              <h6 className="fw-semibold text-slate-700">
                {searchTerm.trim() ? 'No matching records found' : 'No Quotations Found'}
              </h6>
              <p className="text-xs text-slate-500 mb-0">
                {searchTerm.trim()
                  ? `No quotation records match "${searchTerm}". Try clearing your search or updating search terms.`
                  : selectedRfqId !== 'all'
                  ? 'Assigned vendors have not submitted bids for this RFQ yet. Winner selection is disabled.'
                  : 'No vendor quotations match the current filters.'}
              </p>
            </div>
          ) : (
            <div className="table-responsive overflow-x-auto w-full">
              <table className="table table-hover align-middle mb-0 min-w-max w-full" style={{ minWidth: '1100px', fontSize: '0.875rem' }}>
                <thead
                  className="text-uppercase text-slate-600"
                  style={{ fontSize: '0.72rem', letterSpacing: '0.04em', background: '#f1f5f9' }}
                >
                  <tr>
                    {selectedRfqId === 'all' && <th className="ps-4 py-3 whitespace-nowrap">RFQ</th>}
                    <th className="ps-4 py-3 whitespace-nowrap">Vendor Name</th>
                    <th className="py-3 whitespace-nowrap">Company Name</th>
                    <th className="text-end py-3 whitespace-nowrap">Quoted Price</th>
                    <th className="text-center py-3 whitespace-nowrap">Qty</th>
                    <th className="text-end py-3 whitespace-nowrap">Total Price</th>
                    <th className="py-3 whitespace-nowrap">Delivery Time</th>
                    <th className="py-3 whitespace-nowrap">Warranty</th>
                    <th className="py-3 whitespace-nowrap">Remarks</th>
                    <th className="py-3 whitespace-nowrap">Submission Date</th>
                    <th className="py-3 whitespace-nowrap">Status</th>
                    <th className="text-center pe-4 py-3 whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuotations.map((q) => {
                    const isWinner  = q.status === 'accepted' || q.status === 'selected'
                    const isRejected = q.status === 'rejected'
                    const eligible  = canSelectWinner(q)

                    return (
                      <tr
                        key={q.id}
                        className={isWinner ? 'table-success' : isRejected ? 'table-light opacity-75' : ''}
                      >
                        {selectedRfqId === 'all' && (
                          <td className="ps-4">
                            <div className="fw-bold small text-slate-800">{q.rfq_number || `RFQ #${q.rfq}`}</div>
                            <div className="text-xs text-slate-500">{q.rfq_title}</div>
                          </td>
                        )}

                        {/* Vendor username */}
                        <td className={`${selectedRfqId !== 'all' ? 'ps-4' : ''} fw-semibold text-slate-800`}>
                          {q.vendor_username || '—'}
                        </td>

                        {/* Company name */}
                        <td className="fw-bold text-brand-700">
                          {q.vendor_name || '—'}
                        </td>

                        {/* Unit price */}
                        <td className="text-end font-mono">
                          {fmtCurrency(q.unit_price)}
                        </td>

                        {/* Qty */}
                        <td className="text-center font-mono">{q.quantity}</td>

                        {/* Total price */}
                        <td className="text-end fw-bold font-mono text-slate-900">
                          {fmtCurrency(q.total_price)}
                        </td>

                        {/* Delivery time */}
                        <td>{q.delivery_time || '—'}</td>

                        {/* Warranty */}
                        <td>{q.warranty || '—'}</td>

                        {/* Notes / Remarks */}
                        <td
                          className="text-muted small"
                          style={{ maxWidth: 180, whiteSpace: 'normal', wordBreak: 'break-word' }}
                        >
                          {q.notes || '—'}
                        </td>

                        {/* Submission date */}
                        <td className="text-xs text-slate-500">
                          {fmtDate(q.submitted_at || q.created_at)}
                        </td>

                        {/* Status badge */}
                        <td>
                          {renderQuotationStatus(q.status)}
                        </td>

                        {/* Action */}
                        <td className="text-center pe-4">
                          {isWinner ? (
                            /* Generate PO — unchanged existing workflow */
                            <button
                              className="btn btn-sm btn-success fw-bold px-3 shadow-sm d-inline-flex align-items-center gap-1"
                              onClick={async () => {
                                try {
                                  const po = await purchaseOrderService.createPurchaseOrder({ quotation: q.id })
                                  setActionSuccessMsg(
                                    `Purchase Order ${po.poNumber} generated and sent to Manager for approval!`
                                  )
                                  fetchData()
                                } catch (err) {
                                  alert(
                                    err?.response?.data?.quotation?.[0] ||
                                    err?.response?.data?.detail ||
                                    'Failed to generate Purchase Order.'
                                  )
                                }
                              }}
                            >
                              <i className="bi bi-file-earmark-plus"></i> Generate PO
                            </button>
                          ) : eligible ? (
                            <button
                              className="btn btn-sm btn-primary fw-semibold px-3 shadow-sm"
                              onClick={() => setSelectedQuoteForWinner(q)}
                            >
                              Select Winner
                            </button>
                          ) : winnerSelected ? (
                            <span className="text-muted small">—</span>
                          ) : isRejected ? (
                            <span className="text-muted small">—</span>
                          ) : (
                            <span className="text-muted small">Not submitted</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Winner Confirmation Modal */}
      {selectedQuoteForWinner && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content shadow-lg border-0">
              <div
                className="modal-header text-white"
                style={{ background: 'linear-gradient(135deg,#1e293b 0%,#334155 100%)' }}
              >
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-trophy-fill me-2 text-warning"></i> Confirm Winner Selection
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setSelectedQuoteForWinner(null)}
                  disabled={isSubmittingWinner}
                />
              </div>

              <div className="modal-body p-4">
                <p className="text-slate-700 mb-3">
                  Select <strong>{selectedQuoteForWinner.vendor_name}</strong>'s proposal as the
                  winning quotation for{' '}
                  <strong>
                    {selectedQuoteForWinner.rfq_number ||
                      activeRfqDetail?.rfq_number ||
                      `RFQ #${selectedQuoteForWinner.rfq}`}
                  </strong>?
                </p>

                <div className="bg-light p-3 rounded border mb-3">
                  <div className="d-flex justify-content-between mb-2">
                    <span className="text-muted small">Winning Vendor</span>
                    <strong>{selectedQuoteForWinner.vendor_name}</strong>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span className="text-muted small">Total Price</span>
                    <strong className="text-success font-mono">
                      {fmtCurrency(selectedQuoteForWinner.total_price)}
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between mb-2">
                    <span className="text-muted small">Delivery Time</span>
                    <span>{selectedQuoteForWinner.delivery_time || '—'}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span className="text-muted small">Warranty</span>
                    <span>{selectedQuoteForWinner.warranty || '—'}</span>
                  </div>
                </div>

                <div className="alert alert-warning text-xs mb-0 py-2">
                  <i className="bi bi-exclamation-triangle-fill me-1"></i>
                  <strong>This will:</strong>
                  <ul className="mb-0 mt-1 ps-3">
                    <li>Mark this quotation as <strong>Selected (Winner)</strong></li>
                    <li>Mark all other quotations for this RFQ as <strong>Rejected</strong></li>
                    <li>Advance the RFQ status to <strong>APPROVED</strong></li>
                  </ul>
                </div>
              </div>

              <div className="modal-footer bg-light">
                <SecondaryButton
                  onClick={() => setSelectedQuoteForWinner(null)}
                  disabled={isSubmittingWinner}
                >
                  Cancel
                </SecondaryButton>
                <button
                  className="btn btn-success btn-sm fw-bold px-4"
                  onClick={handleSelectWinnerConfirm}
                  disabled={isSubmittingWinner}
                >
                  {isSubmittingWinner ? (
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
      )}
    </PageShell>
  )
}
