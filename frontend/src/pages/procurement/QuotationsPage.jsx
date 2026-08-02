import { useState, useEffect, useCallback } from 'react'
import PageShell from '../../components/ui/PageShell'
import StatusBadge from '../../components/ui/StatusBadge'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import StatCard from '../../components/ui/StatCard'
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons'
import { rfqService } from '../../services/rfqService'
import { quotationService } from '../../services/quotationService'
import { purchaseOrderService } from '../../services/purchaseOrderService'
import apiClient from '../../api/apiClient'

export default function QuotationsPage() {
  const [rfqs, setRfqs] = useState([])
  const [selectedRfqId, setSelectedRfqId] = useState('all')
  const [quotations, setQuotations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Modals & Confirmation
  const [selectedQuoteForWinner, setSelectedQuoteForWinner] = useState(null)
  const [isSubmittingWinner, setIsSubmittingWinner] = useState(false)
  const [actionSuccessMsg, setActionSuccessMsg] = useState(null)

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    submitted: 0,
    accepted: 0,
    rejected: 0,
  })

  // Fetch RFQs for dropdown selector
  const fetchRfqs = useCallback(async () => {
    try {
      const data = await rfqService.getRfqs({ page_size: 100 })
      setRfqs(data.results || [])
    } catch (err) {
      console.error('Failed to fetch RFQs list:', err)
    }
  }, [])

  // Fetch Quotations & Calculate Metrics
  const fetchQuotations = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = { page_size: 100 }
      if (selectedRfqId && selectedRfqId !== 'all') {
        params.rfq = selectedRfqId
      }
      const response = await apiClient.get('/dashboard/quotations/', { params })
      const results = response.data.results || []
      setQuotations(results)

      // Calculate metrics
      setStats({
        total: results.length,
        submitted: results.filter(q => q.status === 'submitted' || q.status === 'under_review').length,
        accepted: results.filter(q => q.status === 'accepted').length,
        rejected: results.filter(q => q.status === 'rejected').length,
      })
    } catch (err) {
      console.error('Failed to fetch quotations:', err)
      setError('Failed to load vendor quotations comparison data.')
    } finally {
      setLoading(false)
    }
  }, [selectedRfqId])

  useEffect(() => {
    fetchRfqs()
  }, [fetchRfqs])

  useEffect(() => {
    fetchQuotations()
  }, [fetchQuotations])

  // Handle Winner Selection Confirmation
  const handleSelectWinnerConfirm = async () => {
    if (!selectedQuoteForWinner) return
    setIsSubmittingWinner(true)
    setActionSuccessMsg(null)
    try {
      const result = await quotationService.selectWinner(selectedQuoteForWinner.id)
      setActionSuccessMsg(result.detail || 'Winning quotation selected successfully!')
      setSelectedQuoteForWinner(null)
      fetchQuotations()
      fetchRfqs() // Refresh RFQ status
    } catch (err) {
      console.error('Error selecting winner:', err)
      alert(err?.response?.data?.detail || 'Failed to select winning quotation.')
    } finally {
      setIsSubmittingWinner(false)
    }
  }

  const fmtDate = (iso) => {
    if (!iso) return '—'
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    })
  }

  const fmtCurrency = (amt) => {
    return `₹${Number(amt || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
  }

  // Selected RFQ Detail Object if an RFQ is explicitly filtered
  const activeRfqDetail = rfqs.find(r => String(r.id) === String(selectedRfqId))

  return (
    <PageShell
      breadcrumbItems={[{ label: 'Home', href: '/procurement/dashboard' }, { label: 'Quotation Comparison' }]}
      title="Quotations & Bid Comparison"
      subtitle="Evaluate vendor proposals, compare pricing and delivery specs, and select winning bid contracts."
      actions={
        <SecondaryButton onClick={fetchQuotations}>
          Refresh List
        </SecondaryButton>
      }
    >
      {/* Alert Banner for Actions */}
      {actionSuccessMsg && (
        <div className="alert alert-success alert-dismissible fade show d-flex align-items-center mb-4" role="alert">
          <i className="bi bi-check-circle-fill me-2 fs-5"></i>
          <div>{actionSuccessMsg}</div>
          <button type="button" className="btn-close" onClick={() => setActionSuccessMsg(null)}></button>
        </div>
      )}

      {/* Overview Stat Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Total Quotations" value={stats.total} icon="clipboard-data" tone="primary" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Pending Review" value={stats.submitted} icon="hourglass-split" tone="warning" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Selected Winners" value={stats.accepted} icon="trophy" tone="success" />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatCard title="Rejected Proposals" value={stats.rejected} icon="x-circle" tone="danger" />
        </div>
      </div>

      {/* RFQ Selector Header */}
      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body p-4">
          <div className="row align-items-center g-3">
            <div className="col-12 col-md-6">
              <label className="form-label fw-bold text-slate-700 mb-1" style={{ fontSize: '0.85rem' }}>
                Filter / Compare by RFQ Requirement *
              </label>
              <select
                className="form-select border-slate-300 rounded-lg shadow-sm"
                value={selectedRfqId}
                onChange={(e) => setSelectedRfqId(e.target.value)}
              >
                <option value="all">-- All RFQs & Submitted Bids --</option>
                {rfqs.map((rfq) => (
                  <option key={rfq.id} value={rfq.id}>
                    {rfq.rfq_number} - {rfq.title} (Status: {rfq.status.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {activeRfqDetail && (
              <div className="col-12 col-md-6 border-start-md ps-md-4">
                <div className="d-flex align-items-center justify-content-between mb-1">
                  <span className="fw-bold text-slate-800">{activeRfqDetail.title}</span>
                  <StatusBadge status={activeRfqDetail.status} />
                </div>
                <div className="text-muted text-xs font-sans">
                  <span>Category: <strong>{activeRfqDetail.category}</strong></span> | {' '}
                  <span>Deadline: <strong className="text-danger">{fmtDate(activeRfqDetail.deadline)}</strong></span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Quotations Bidding Comparison Table */}
      <div className="card shadow-sm border-0 mb-4">
        <div className="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center">
          <h5 className="fw-bold text-slate-800 mb-0">
            {selectedRfqId === 'all' ? 'All Vendor Quotations Directory' : `Bidding Proposals for ${activeRfqDetail?.rfq_number || 'Selected RFQ'}`}
          </h5>
          <span className="badge bg-light text-dark border">
            {quotations.length} {quotations.length === 1 ? 'Proposal' : 'Proposals'}
          </span>
        </div>

        <div className="card-body p-0">
          {loading ? (
            <div className="py-5 text-center">
              <LoadingSpinner label="Loading quotations comparison data..." />
            </div>
          ) : error ? (
            <div className="p-4 text-center text-danger">{error}</div>
          ) : quotations.length === 0 ? (
            <div className="py-5 text-center text-muted">
              <i className="bi bi-file-earmark-x fs-1 d-block mb-2 text-slate-400"></i>
              <h6 className="fw-semibold text-slate-700">No Quotations Found</h6>
              <p className="text-xs text-slate-500 mb-0">
                {selectedRfqId !== 'all' ? 'Assigned vendors have not submitted bids for this RFQ yet.' : 'No vendor quotations found matching current filters.'}
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light text-uppercase text-slate-650 font-mono" style={{ fontSize: '0.75rem' }}>
                  <tr>
                    <th className="ps-4">RFQ Code & Title</th>
                    <th>Vendor Name</th>
                    <th className="text-end">Unit Price</th>
                    <th className="text-center">Qty</th>
                    <th className="text-end">Total Price</th>
                    <th>Delivery Time</th>
                    <th>Warranty</th>
                    <th>Submitted On</th>
                    <th>Status</th>
                    <th className="text-center pe-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {quotations.map((q) => {
                    const isWinner = q.status === 'accepted'
                    const isRejected = q.status === 'rejected'

                    return (
                      <tr key={q.id} className={isWinner ? 'table-success' : isRejected ? 'table-light opacity-75' : ''}>
                        <td className="ps-4">
                          <div className="fw-bold text-slate-800">{q.rfq_number || `RFQ #${q.rfq}`}</div>
                          <div className="text-xs text-slate-500">{q.rfq_title}</div>
                        </td>
                        <td className="fw-bold text-brand-700">
                          {q.vendor_name || 'Vendor'}
                        </td>
                        <td className="text-end font-mono">
                          {fmtCurrency(q.unit_price)}
                        </td>
                        <td className="text-center font-mono">
                          {q.quantity}
                        </td>
                        <td className="text-end fw-extrabold text-slate-900 font-mono">
                          {fmtCurrency(q.total_price)}
                        </td>
                        <td className="text-slate-700 text-sm">
                          {q.delivery_time || '—'}
                        </td>
                        <td className="text-slate-700 text-sm">
                          {q.warranty || '—'}
                        </td>
                        <td className="text-slate-500 text-xs">
                          {fmtDate(q.submitted_at || q.created_at)}
                        </td>
                        <td>
                          {isWinner ? (
                            <span className="badge bg-success px-2.5 py-1 text-uppercase">
                              <i className="bi bi-trophy-fill me-1"></i> Selected Winner
                            </span>
                          ) : isRejected ? (
                            <span className="badge bg-danger px-2.5 py-1 text-uppercase">
                              <i className="bi bi-x-circle me-1"></i> Rejected
                            </span>
                          ) : (
                            <span className="badge bg-warning text-dark px-2.5 py-1 text-uppercase">
                              {q.status}
                            </span>
                          )}
                        </td>
                        <td className="text-center pe-4">
                          {isWinner ? (
                            <button
                              className="btn btn-sm btn-success fw-bold px-3 shadow-sm d-inline-flex align-items-center gap-1"
                              onClick={async () => {
                                try {
                                  const po = await purchaseOrderService.createPurchaseOrder({ quotation: q.id })
                                  setActionSuccessMsg(`Purchase Order ${po.poNumber} generated successfully and routed to Manager for approval!`)
                                  fetchQuotations()
                                } catch (err) {
                                  alert(err?.response?.data?.quotation?.[0] || err?.response?.data?.detail || 'Failed to generate Purchase Order.')
                                }
                              }}
                            >
                              <i className="bi bi-file-earmark-plus"></i> Generate PO
                            </button>
                          ) : (
                            <button
                              className="btn btn-sm btn-primary fw-semibold px-3 shadow-sm"
                              onClick={() => setSelectedQuoteForWinner(q)}
                            >
                              Select Winner
                            </button>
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

      {/* Confirmation Modal */}
      {selectedQuoteForWinner && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex={-1}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content shadow-lg border-0">
              <div className="modal-header bg-slate-900 text-white">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-trophy-fill me-2 text-warning"></i> Confirm Winner Selection
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setSelectedQuoteForWinner(null)}
                  disabled={isSubmittingWinner}
                ></button>
              </div>

              <div className="modal-body p-4">
                <p className="text-slate-700 mb-3">
                  Are you sure you want to select <strong>{selectedQuoteForWinner.vendor_name}</strong>'s proposal as the winning quotation for <strong>{selectedQuoteForWinner.rfq_number || `RFQ #${selectedQuoteForWinner.rfq}`}</strong>?
                </p>

                <div className="bg-light p-3 rounded-lg border mb-3">
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted text-xs">Winning Vendor:</span>
                    <strong className="text-slate-800">{selectedQuoteForWinner.vendor_name}</strong>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted text-xs">Quotation Amount:</span>
                    <strong className="text-success font-mono">{fmtCurrency(selectedQuoteForWinner.total_price)}</strong>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted text-xs">Delivery Commitment:</span>
                    <span className="text-slate-700">{selectedQuoteForWinner.delivery_time || '—'}</span>
                  </div>
                </div>

                <div className="alert alert-warning text-xs mb-0">
                  <i className="bi bi-exclamation-triangle-fill me-1"></i>
                  <strong>Automated Workflow Action:</strong> Marking this quotation as <strong>Selected</strong> will automatically mark all other competing vendor quotations for this RFQ as <strong>Rejected</strong>, and advance the RFQ status to <strong>APPROVED</strong>.
                </div>
              </div>

              <div className="modal-footer bg-light">
                <SecondaryButton
                  onClick={() => setSelectedQuoteForWinner(null)}
                  disabled={isSubmittingWinner}
                >
                  Cancel
                </SecondaryButton>
                <PrimaryButton
                  onClick={handleSelectWinnerConfirm}
                  disabled={isSubmittingWinner}
                >
                  {isSubmittingWinner ? 'Processing...' : 'Confirm Winner Selection'}
                </PrimaryButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}
