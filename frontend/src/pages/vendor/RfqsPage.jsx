import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import PageShell from '../../components/ui/PageShell'
import DataTable from '../../components/ui/DataTable'
import StatusBadge from '../../components/ui/StatusBadge'
import SearchBar from '../../components/ui/SearchBar'
import FilterBar from '../../components/ui/FilterBar'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons'
import { rfqService } from '../../services/rfqService'

export default function RfqsPage() {
  const navigate = useNavigate()
  // Page / List View State
  const [rfqs, setRfqs] = useState([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')

  // Pagination & Sorting
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [sortBy, setSortBy] = useState('-created_at')

  // Detailed View State
  const [selectedRfqId, setSelectedRfqId] = useState(null)
  const [detailRfq, setDetailRfq] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState(null)

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm)
      setPage(1)
    }, 250)
    return () => clearTimeout(handler)
  }, [searchTerm])

  // Fetch RFQs list
  const fetchRfqs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await rfqService.getAssignedRfqs({ page_size: 200 })
      setRfqs(data.results || [])
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to fetch assigned RFQs.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRfqs()
  }, [fetchRfqs])

  // Real-time client-side search, filter, and sort
  const filteredRfqs = rfqs.filter((rfq) => {
    if (statusFilter !== 'all' && rfq.status !== statusFilter) return false
    if (priorityFilter !== 'all' && rfq.priority !== priorityFilter) return false
    if (!searchTerm.trim()) return true

    const term = searchTerm.toLowerCase().trim()
    const rfqNum = String(rfq.rfq_number || '').toLowerCase()
    const title = String(rfq.title || '').toLowerCase()
    const desc = String(rfq.description || '').toLowerCase()
    const cat = String(rfq.category || '').toLowerCase()
    const status = String(rfq.status || '').toLowerCase()
    const priority = String(rfq.priority || '').toLowerCase()
    const officer = String(rfq.created_by_username || '').toLowerCase()

    return (
      rfqNum.includes(term) ||
      title.includes(term) ||
      desc.includes(term) ||
      cat.includes(term) ||
      status.includes(term) ||
      priority.includes(term) ||
      officer.includes(term)
    )
  })

  const sortedRfqs = [...filteredRfqs].sort((a, b) => {
    const isDesc = sortBy.startsWith('-')
    const key = isDesc ? sortBy.slice(1) : sortBy

    let valA = a[key]
    let valB = b[key]

    if (valA === undefined || valA === null) valA = ''
    if (valB === undefined || valB === null) valB = ''

    if (typeof valA === 'string') valA = valA.toLowerCase()
    if (typeof valB === 'string') valB = valB.toLowerCase()

    if (valA < valB) return isDesc ? 1 : -1
    if (valA > valB) return isDesc ? -1 : 1
    return 0
  })

  const totalFilteredCount = sortedRfqs.length
  const totalPages = Math.max(1, Math.ceil(totalFilteredCount / pageSize))
  const currentPage = Math.min(page, totalPages)
  const paginatedRfqs = sortedRfqs.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  // Fetch single RFQ details
  const fetchRfqDetail = useCallback(async (id) => {
    setDetailLoading(true)
    setDetailError(null)
    try {
      const data = await rfqService.getRfqDetail(id)
      setDetailRfq(data)
    } catch (err) {
      setDetailError(err?.response?.data?.detail || 'Failed to load RFQ details.')
    } finally {
      setDetailLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedRfqId) {
      fetchRfqDetail(selectedRfqId)
    } else {
      setDetailRfq(null)
    }
  }, [selectedRfqId, fetchRfqDetail])

  // Format Helper
  const fmtDate = (iso) => {
    if (!iso) return '—'
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    })
  }

  const getPriorityBadge = (priority) => {
    if (!priority) return null
    const color = priority.toLowerCase() === 'high'
      ? 'danger'
      : priority.toLowerCase() === 'medium'
      ? 'warning text-dark'
      : 'secondary'
    return <span className={`badge bg-${color}`}>{priority.toUpperCase()}</span>
  }

  // Render Detailed View
  if (selectedRfqId) {
    const metaTitle = `RFQ Details - ${detailRfq?.rfq_number || 'Loading...'}`
    return (
      <PageShell
        breadcrumbItems={[
          { label: 'Home', href: '/vendor/dashboard' },
          { label: 'Assigned RFQs', onClick: () => setSelectedRfqId(null) },
          { label: detailRfq?.rfq_number || 'Details' },
        ]}
        title={metaTitle}
        subtitle="Review full requirement details and submit bidding proposals."
        actions={
          <SecondaryButton onClick={() => setSelectedRfqId(null)}>
            Back to List
          </SecondaryButton>
        }
      >
        {detailLoading ? (
          <div className="py-5 text-center">
            <LoadingSpinner label="Loading RFQ details..." />
          </div>
        ) : detailError ? (
          <div className="alert alert-danger" role="alert">
            {detailError}
            <button className="btn btn-sm btn-outline-danger ms-3" onClick={() => fetchRfqDetail(selectedRfqId)}>
              Retry
            </button>
          </div>
        ) : detailRfq ? (
          <div className="card shadow-sm border-0">
            <div className="card-body p-4">
              <div className="row g-4">
                <div className="col-12 col-md-8">
                  <div className="mb-4">
                    <h5 className="text-muted text-uppercase fw-semibold mb-2" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                      RFQ Title
                    </h5>
                    <h3 className="fw-bold text-slate-800">{detailRfq.title}</h3>
                  </div>

                  <div className="mb-4">
                    <h5 className="text-muted text-uppercase fw-semibold mb-2" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                      Description
                    </h5>
                    <p className="text-slate-600 font-sans lh-base" style={{ whiteSpace: 'pre-line' }}>
                      {detailRfq.description || 'No description provided.'}
                    </p>
                  </div>
                </div>

                <div className="col-12 col-md-4 border-start ps-md-4">
                  <div className="card bg-light border-0 shadow-none p-3 mb-4">
                    <h6 className="fw-bold mb-3">Specifications</h6>
                    
                    <div className="mb-3">
                      <span className="text-muted d-block text-uppercase fw-semibold mb-1" style={{ fontSize: '0.65rem' }}>RFQ Number</span>
                      <strong className="text-slate-800">{detailRfq.rfq_number || '—'}</strong>
                    </div>

                    <div className="mb-3">
                      <span className="text-muted d-block text-uppercase fw-semibold mb-1" style={{ fontSize: '0.65rem' }}>Category</span>
                      <span className="badge bg-dark">{detailRfq.category}</span>
                    </div>

                    <div className="mb-3">
                      <span className="text-muted d-block text-uppercase fw-semibold mb-1" style={{ fontSize: '0.65rem' }}>Priority</span>
                      {getPriorityBadge(detailRfq.priority)}
                    </div>

                    <div className="mb-3">
                      <span className="text-muted d-block text-uppercase fw-semibold mb-1" style={{ fontSize: '0.65rem' }}>Status</span>
                      <StatusBadge status={detailRfq.status} />
                    </div>
                  </div>

                  <div className="card bg-light border-0 shadow-none p-3">
                    <h6 className="fw-bold mb-3">Key Dates & Sourcing</h6>
                    
                    <div className="mb-3">
                      <span className="text-muted d-block text-uppercase fw-semibold mb-1" style={{ fontSize: '0.65rem' }}>Assigned Date</span>
                      <strong className="text-slate-800">{fmtDate(detailRfq.assigned_date)}</strong>
                    </div>

                    <div className="mb-3">
                      <span className="text-muted d-block text-uppercase fw-semibold mb-1" style={{ fontSize: '0.65rem' }}>Due Date</span>
                      <strong className="text-danger">{fmtDate(detailRfq.deadline)}</strong>
                    </div>

                    <div className="mb-0">
                      <span className="text-muted d-block text-uppercase fw-semibold mb-1" style={{ fontSize: '0.65rem' }}>Sourcing Officer</span>
                      <strong className="text-slate-800">{detailRfq.created_by_username || '—'}</strong>
                    </div>
                  </div>
                </div>

                <div className="col-12 mt-4 pt-3 border-top d-flex gap-2">
                  {detailRfq.status === 'assigned' && (
                    <PrimaryButton onClick={() => navigate(`/vendor/quotations?rfq_id=${detailRfq.id}`)}>
                      Submit Quotation
                    </PrimaryButton>
                  )}
                  <SecondaryButton onClick={() => setSelectedRfqId(null)}>
                    Back to List
                  </SecondaryButton>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </PageShell>
    )
  }

  // Render List View
  return (
    <PageShell
      breadcrumbItems={[{ label: 'Home', href: '/vendor/dashboard' }, { label: 'Assigned RFQs' }]}
      title="Assigned RFQs"
      subtitle="Review requests assigned to your organization, and submit bid quotations."
      actions={
        <SecondaryButton onClick={() => fetchRfqs()}>
          Refresh List
        </SecondaryButton>
      }
    >
      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body">
          {/* Filters and Search Bar */}
          <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
            <h5 className="fw-semibold mb-0">RFQ Registry</h5>
            <FilterBar>
              <SearchBar
                placeholder="Search by Title, Ref..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              
              <select
                className="form-select select-field"
                style={{ width: '150px', height: '40px' }}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setPage(1)
                }}
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="assigned">Assigned</option>
                <option value="quoted">Quoted</option>
                <option value="comparison_pending">Comparison Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="closed">Closed</option>
              </select>

              <select
                className="form-select select-field"
                style={{ width: '150px', height: '40px' }}
                value={priorityFilter}
                onChange={(e) => {
                  setPriorityFilter(e.target.value)
                  setPage(1)
                }}
              >
                <option value="all">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>

              <select
                className="form-select select-field"
                style={{ width: '160px', height: '40px' }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="-created_at">Newest Assigned</option>
                <option value="created_at">Oldest Assigned</option>
                <option value="rfq_number">RFQ Number (Asc)</option>
                <option value="-rfq_number">RFQ Number (Desc)</option>
                <option value="title">Title (A-Z)</option>
                <option value="-title">Title (Z-A)</option>
                <option value="deadline">Due Date (Asc)</option>
                <option value="-deadline">Due Date (Desc)</option>
                <option value="priority">Priority (Asc)</option>
                <option value="-priority">Priority (Desc)</option>
              </select>
            </FilterBar>
          </div>

          {/* Dynamic Content */}
          {loading ? (
            <div className="py-5 text-center">
              <LoadingSpinner label="Fetching assigned RFQs..." />
            </div>
          ) : error ? (
            <div className="alert alert-danger my-3" role="alert">
              {error}
            </div>
          ) : (
            <>
              <DataTable
                columns={[
                  { key: 'rfq_number', label: 'RFQ Number' },
                  { key: 'title', label: 'Title' },
                  { key: 'description', label: 'Description', render: (row) => row.description ? (row.description.length > 50 ? row.description.substring(0, 50) + '...' : row.description) : '—' },
                  { key: 'category', label: 'Category', render: (row) => <span className="badge bg-dark">{row.category}</span> },
                  { key: 'assigned_date', label: 'Assigned Date', render: (row) => fmtDate(row.assigned_date) },
                  { key: 'deadline', label: 'Due Date', render: (row) => fmtDate(row.deadline) },
                  { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
                  { key: 'priority', label: 'Priority', render: (row) => getPriorityBadge(row.priority) },
                  { key: 'created_by_username', label: 'Procurement Officer' },
                  {
                    key: 'actions',
                    label: 'Actions',
                    render: (row) => (
                      <div className="d-flex gap-1 justify-content-end">
                        <SecondaryButton size="sm" onClick={() => setSelectedRfqId(row.id)}>
                          View Details
                        </SecondaryButton>
                        {(!row.my_quotation_status || row.my_quotation_status === 'draft') ? (
                          <PrimaryButton size="sm" onClick={() => navigate(`/vendor/quotations?rfq_id=${row.id}`)}>
                            Submit Quotation
                          </PrimaryButton>
                        ) : (
                          <SecondaryButton size="sm" onClick={() => navigate(`/vendor/quotations?rfq_id=${row.id}`)}>
                            View Quotation
                          </SecondaryButton>
                        )}
                      </div>
                    ),
                  },
                ]}
                rows={paginatedRfqs}
                emptyMessage={searchTerm.trim() ? "No matching records found" : "No assigned RFQs match your filters."}
              />

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="d-flex justify-content-between align-items-center mt-3">
                  <span className="text-muted small">
                    Showing Page {currentPage} of {totalPages} ({totalFilteredCount} RFQs total)
                  </span>
                  <div className="d-flex gap-2">
                    <button
                      className="btn btn-sm btn-outline-secondary"
                      disabled={currentPage === 1}
                      onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    >
                      Previous
                    </button>
                    <button
                      className="btn btn-sm btn-outline-secondary"
                      disabled={currentPage === totalPages}
                      onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </PageShell>
  )
}
