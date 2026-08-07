import { useState, useEffect, useCallback } from 'react'
import PageShell from '../../components/ui/PageShell'
import DataTable from '../../components/ui/DataTable'
import StatusBadge from '../../components/ui/StatusBadge'
import SearchBar from '../../components/ui/SearchBar'
import FilterBar from '../../components/ui/FilterBar'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import StatCard from '../../components/ui/StatCard'
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons'
import { rfqService } from '../../services/rfqService'
import { quotationService } from '../../services/quotationService'
import apiClient from '../../api/apiClient'
import QuotationComparisonModal from '../../components/quotations/QuotationComparisonModal'
import { getTodayDateString, isDateValidForSubmission } from '../../utils/dateValidation'

export default function RfqsPage() {
  // Page / List View State
  const [rfqs, setRfqs] = useState([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    assigned: 0,
    quoted: 0,
  })

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')

  // Pagination & Sorting
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [sortBy, setSortBy] = useState('-created_at')

  // Modals & Details View
  const [selectedRfqId, setSelectedRfqId] = useState(null)
  const [detailRfq, setDetailRfq] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [quotations, setQuotations] = useState([])

  const [activeVendors, setActiveVendors] = useState([])
  const [vendorsLoading, setVendorsLoading] = useState(false)

  // ── Comparison Modal state ──────────────────────────────────────────
  const [compareRfq, setCompareRfq] = useState(null)   // { id, rfq_number, title } | null

  const handleOpenComparison = (rfq) => {
    setCompareRfq({ id: rfq.id, rfq_number: rfq.rfq_number, title: rfq.title })
  }

  const handleCloseComparison = () => {
    setCompareRfq(null)
  }

  const handleWinnerSelected = () => {
    // Refresh the RFQ list so the status badge updates
    fetchRfqs()
    // If the detail panel is open for the same RFQ, refresh it too
    if (selectedRfqId && compareRfq && selectedRfqId === compareRfq.id) {
      fetchRfqDetailAndQuotations(selectedRfqId)
    }
  }
  // ── End Comparison Modal state ──────────────────────────────────────

  // Create/Edit form states
  const [showFormModal, setShowFormModal] = useState(false)
  const [formRfqId, setFormRfqId] = useState(null) // if null, creating. if set, editing.
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'IT & Hardware',
    priority: 'medium',
    deadline: '',
    assigned_vendors: [],
  })
  const [formErrors, setFormErrors] = useState({})
  const [formSubmitting, setFormSubmitting] = useState(false)
  const [originalDeadline, setOriginalDeadline] = useState(null)

  // Delete modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteRfqId, setDeleteRfqId] = useState(null)
  const [deleteNumber, setDeleteNumber] = useState('')
  const [deleteSubmitting, setDeleteSubmitting] = useState(false)

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm)
      setPage(1)
    }, 250)
    return () => clearTimeout(handler)
  }, [searchTerm])

  // Fetch active vendors for assignment
  const fetchActiveVendors = async () => {
    setVendorsLoading(true)
    try {
      const data = await rfqService.getActiveVendors()
      setActiveVendors(data || [])
    } catch (err) {
      console.error('Failed to fetch active vendors for dropdown', err)
    } finally {
      setVendorsLoading(false)
    }
  }

  // Fetch RFQs list
  const fetchRfqs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {
        page,
        page_size: pageSize,
        sort_by: sortBy,
      }
      if (debouncedSearch) params.search = debouncedSearch
      if (statusFilter !== 'all') params.status = statusFilter
      if (priorityFilter !== 'all') params.priority = priorityFilter
      if (categoryFilter !== 'all') params.category = categoryFilter

      const data = await rfqService.getRfqs(params)
      setRfqs(data.results || [])
      setCount(data.count || 0)

      // Calculate stats based on fetched / local count if database count isn't already grouped
      // Let's call a separate unpaginated request or query metrics from results
      const allRes = await rfqService.getRfqs({ page_size: 1000 })
      const allResults = allRes.results || []
      setStats({
        total: allResults.length,
        open: allResults.filter(r => r.status === 'open').length,
        assigned: allResults.filter(r => r.status === 'assigned').length,
        quoted: allResults.filter(r => ['quoted', 'comparison_pending'].includes(r.status)).length,
      })
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to fetch RFQs.')
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, sortBy, debouncedSearch, statusFilter, priorityFilter, categoryFilter])

  useEffect(() => {
    fetchRfqs()
  }, [fetchRfqs])

  // Fetch single RFQ details + submitted quotations
  const fetchRfqDetailAndQuotations = useCallback(async (id) => {
    setDetailLoading(true)
    try {
      const rfqData = await rfqService.getRfqDetail(id)
      setDetailRfq(rfqData)

      // Fetch quotations submitted for this RFQ
      const qResponse = await apiClient.get('/dashboard/quotations/', { params: { rfq: id, page_size: 100 } })
      setQuotations(qResponse.data.results || [])
    } catch (err) {
      console.error('Failed to load RFQ details/quotations', err)
      alert('Failed to load RFQ details.')
      setSelectedRfqId(null)
    } finally {
      setDetailLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedRfqId) {
      fetchRfqDetailAndQuotations(selectedRfqId)
    } else {
      setDetailRfq(null)
      setQuotations([])
    }
  }, [selectedRfqId, fetchRfqDetailAndQuotations])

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

  const totalPages = Math.ceil(count / pageSize)

  // Handle Form Open
  const handleOpenForm = async (rfq = null) => {
    await fetchActiveVendors()
    setFormErrors({})

    if (rfq) {
      // Editing
      setFormRfqId(rfq.id)
      setOriginalDeadline(rfq.deadline || null)
      setFormData({
        title: rfq.title,
        description: rfq.description || '',
        category: rfq.category || 'IT & Hardware',
        priority: rfq.priority || 'medium',
        deadline: rfq.deadline || '',
        assigned_vendors: rfq.assigned_vendors || [],
      })
    } else {
      // Creating
      setFormRfqId(null)
      setOriginalDeadline(null)
      setFormData({
        title: '',
        description: '',
        category: 'IT & Hardware',
        priority: 'medium',
        deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        assigned_vendors: [],
      })
    }
    setShowFormModal(true)
  }

  // Handle Form Change
  const handleFormChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  // Handle Vendor Checkbox Change
  const handleVendorCheckboxChange = (vendorId) => {
    setFormData(prev => {
      const current = prev.assigned_vendors
      const updated = current.includes(vendorId)
        ? current.filter(id => id !== vendorId)
        : [...current, vendorId]
      return { ...prev, assigned_vendors: updated }
    })
  }

  // Validate form
  const validateForm = () => {
    const errors = {}
    if (!formData.title.trim()) errors.title = 'Title is required.'
    if (!formData.category) errors.category = 'Category is required.'
    if (!formData.deadline) {
      errors.deadline = 'Due date is required.'
    } else if (!isDateValidForSubmission(formData.deadline, originalDeadline)) {
      errors.deadline = 'Due date cannot be in the past.'
    }
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Submit Form (Create / Edit)
  const handleFormSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) return

    setFormSubmitting(true)
    try {
      if (formRfqId) {
        // Edit
        await rfqService.updateRfq(formRfqId, formData)
      } else {
        // Create
        await rfqService.createRfq(formData)
      }
      setShowFormModal(false)
      fetchRfqs()
      if (selectedRfqId === formRfqId && formRfqId) {
        fetchRfqDetailAndQuotations(formRfqId) // refresh detail view
      }
    } catch (err) {
      console.error(err)
      alert(err?.response?.data?.detail || 'An error occurred while saving the RFQ.')
    } finally {
      setFormSubmitting(false)
    }
  }

  // Handle Delete Modal
  const handleOpenDelete = (rfq) => {
    setDeleteRfqId(rfq.id)
    setDeleteNumber(rfq.rfq_number || 'RFQ')
    setShowDeleteModal(true)
  }

  const handleDeleteSubmit = async () => {
    setDeleteSubmitting(true)
    try {
      await rfqService.deleteRfq(deleteRfqId)
      setShowDeleteModal(false)
      setSelectedRfqId(null)
      fetchRfqs()
    } catch (err) {
      console.error(err)
      alert('Failed to delete RFQ.')
    } finally {
      setDeleteSubmitting(false)
    }
  }

  // Render Detailed View
  if (selectedRfqId) {
    return (
      <>
      <PageShell
        breadcrumbItems={[
          { label: 'Home', href: '/procurement/dashboard' },
          { label: 'RFQ Management', onClick: () => setSelectedRfqId(null) },
          { label: detailRfq?.rfq_number || 'Details' },
        ]}
        title={`RFQ Details - ${detailRfq?.rfq_number || 'Loading...'}`}
        subtitle="Review sourses, monitor assigned vendor portals, and compare bid responses."
        actions={
          <div className="d-flex gap-2">
            <SecondaryButton onClick={() => setSelectedRfqId(null)}>
              Back to List
            </SecondaryButton>
            {detailRfq && (
              <>
                {['quoted', 'comparison_pending', 'assigned', 'approved'].includes(detailRfq.status) && (
                  <button
                    className="btn btn-primary btn-sm fw-semibold d-inline-flex align-items-center gap-1"
                    onClick={() => handleOpenComparison(detailRfq)}
                  >
                    <i className="bi bi-bar-chart-line"></i> Compare Quotations
                  </button>
                )}
                <SecondaryButton onClick={() => handleOpenForm(detailRfq)}>
                  Edit RFQ
                </SecondaryButton>
                <SecondaryButton className="text-danger border-danger hover:bg-danger/10" onClick={() => handleOpenDelete(detailRfq)}>
                  Delete RFQ
                </SecondaryButton>
              </>
            )}
          </div>
        }
      >
        {detailLoading ? (
          <div className="py-5 text-center">
            <LoadingSpinner label="Loading RFQ data..." />
          </div>
        ) : detailRfq ? (
          <div className="row g-4">
            {/* Specs & Information */}
            <div className="col-12 col-lg-8">
              <div className="card shadow-sm border-0 mb-4">
                <div className="card-body p-4">
                  <h5 className="text-muted text-uppercase fw-semibold mb-2" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                    RFQ Title
                  </h5>
                  <h3 className="fw-bold text-slate-800 mb-4">{detailRfq.title}</h3>

                  <h5 className="text-muted text-uppercase fw-semibold mb-2" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                    Requirement Description
                  </h5>
                  <p className="text-slate-600 font-sans lh-base mb-0" style={{ whiteSpace: 'pre-line' }}>
                    {detailRfq.description || 'No description provided.'}
                  </p>
                </div>
              </div>

              {/* Quotations Bidding Comparison Sheet */}
              <div className="card shadow-sm border-0">
                <div className="card-body p-4">
                  <h5 className="fw-bold text-slate-800 mb-3">Submitted Quotations Comparison</h5>
                  {quotations.length === 0 ? (
                    <div className="py-4 text-center text-muted">
                      <i className="bi bi-file-earmark-spreadsheet fs-2 d-block mb-2"></i>
                      <span>No quotations submitted yet by assigned vendors.</span>
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-hover align-middle border-top">
                        <thead className="table-light text-xs text-uppercase">
                          <tr>
                            <th>Vendor</th>
                            <th className="text-end">Unit Price</th>
                            <th className="text-center">Qty</th>
                            <th className="text-end">Total Price</th>
                            <th>Delivery</th>
                            <th>Warranty</th>
                            <th>Submitted Date</th>
                            <th>Status</th>
                            <th className="text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {quotations.map((q) => {
                            const isWinner = q.status === 'accepted' || q.status === 'selected'
                            const isRejected = q.status === 'rejected'
                            return (
                              <tr key={q.id} className={isWinner ? 'table-success' : isRejected ? 'table-light opacity-75' : ''}>
                                <td className="fw-semibold text-brand-700">{q.vendor_name}</td>
                                <td className="text-end">₹{Number(q.unit_price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                                <td className="text-center">{q.quantity}</td>
                                <td className="text-end fw-bold text-slate-800">₹{Number(q.total_price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                                <td>{q.delivery_time || '—'}</td>
                                <td>{q.warranty || '—'}</td>
                                <td className="text-xs text-slate-500">{fmtDate(q.submitted_at || q.created_at)}</td>
                                <td>
                                  {isWinner ? (
                                    <span className="badge bg-success"><i className="bi bi-trophy-fill me-1"></i> Selected Winner</span>
                                  ) : isRejected ? (
                                    <span className="badge bg-danger">Rejected</span>
                                  ) : (
                                    <span className="badge bg-warning text-dark">{q.status.toUpperCase()}</span>
                                  )}
                                </td>
                                <td className="text-center">
                                  {isWinner ? (
                                    <span className="badge bg-success-subtle text-success border border-success fw-bold px-2 py-1">Winner</span>
                                  ) : (
                                    <button
                                      className="btn btn-sm btn-primary py-1 px-2.5 text-xs fw-semibold shadow-sm"
                                      onClick={async () => {
                                        if (window.confirm(`Select ${q.vendor_name}'s quote of ₹${Number(q.total_price).toLocaleString()} as the winning bid for this RFQ? All other quotes will be marked as rejected.`)) {
                                          try {
                                            await quotationService.selectWinner(q.id)
                                            alert('Winning quotation selected successfully!')
                                            fetchRfqDetailAndQuotations(selectedRfqId)
                                            fetchRfqs()
                                          } catch (err) {
                                            alert(err?.response?.data?.detail || 'Failed to select winning quotation.')
                                          }
                                        }
                                      }}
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
            </div>

            {/* Sidebar Details & Assigned Vendors */}
            <div className="col-12 col-lg-4">
              <div className="card bg-white shadow-sm border-0 p-3 mb-4">
                <h6 className="fw-bold mb-3 border-bottom pb-2">Specifications</h6>
                
                <div className="mb-3">
                  <span className="text-muted d-block text-uppercase fw-semibold mb-1" style={{ fontSize: '0.65rem' }}>RFQ Code</span>
                  <strong className="text-slate-800">{detailRfq.rfq_number}</strong>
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

                <div className="mb-3">
                  <span className="text-muted d-block text-uppercase fw-semibold mb-1" style={{ fontSize: '0.65rem' }}>Due Date</span>
                  <strong className="text-danger">{fmtDate(detailRfq.deadline)}</strong>
                </div>

                <div className="mb-0">
                  <span className="text-muted d-block text-uppercase fw-semibold mb-1" style={{ fontSize: '0.65rem' }}>Sourcing Officer</span>
                  <strong className="text-slate-800">{detailRfq.created_by_username}</strong>
                </div>
              </div>

              {/* Assigned Vendors Checklist info */}
              <div className="card bg-white shadow-sm border-0 p-3">
                <h6 className="fw-bold mb-3 border-bottom pb-2">Assigned Vendors ({detailRfq.assigned_vendors_details?.length || 0})</h6>
                {detailRfq.assigned_vendors_details?.length === 0 ? (
                  <span className="text-muted small">No vendors assigned to this RFQ yet.</span>
                ) : (
                  <ul className="list-unstyled mb-0">
                    {detailRfq.assigned_vendors_details.map((vendor) => (
                      <li key={vendor.id} className="py-2 border-bottom last:border-0 d-flex justify-content-between align-items-center">
                        <div>
                          <strong className="text-slate-800 d-block small">{vendor.company_name}</strong>
                          <span className="text-muted small" style={{ fontSize: '0.7rem' }}>{vendor.contact_email}</span>
                        </div>
                        <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-20 small">PORTAL LINKED</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ) : null}

      </PageShell>

      {/* Comparison Modal — rendered outside PageShell so it overlays everything */}
      {compareRfq && (
        <QuotationComparisonModal
          rfqId={compareRfq.id}
          rfqNumber={compareRfq.rfq_number}
          rfqTitle={compareRfq.title}
          onClose={handleCloseComparison}
          onWinnerSelected={handleWinnerSelected}
        />
      )}
    </>
    )
  }

  // Render List View
  return (
    <>
    <PageShell
      breadcrumbItems={[{ label: 'Home', href: '/procurement/dashboard' }, { label: 'RFQ Sourcing' }]}
      title="RFQ Management"
      subtitle="Review requests, map multiple portal vendors, compare bids and approve sourcing contracts."
      actions={
        <div className="d-flex gap-2">
          <SecondaryButton onClick={() => fetchRfqs()}>
            Refresh
          </SecondaryButton>
          <PrimaryButton onClick={() => handleOpenForm()}>
            Create RFQ
          </PrimaryButton>
        </div>
      }
    >
      {/* Metric Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-md-3">
          <StatCard title="Total RFQs Raised" value={stats.total} icon="📋" tone="primary" />
        </div>
        <div className="col-12 col-sm-6 col-md-3">
          <StatCard title="Open Requests" value={stats.open} icon="🔓" tone="success" />
        </div>
        <div className="col-12 col-sm-6 col-md-3">
          <StatCard title="Assigned / Active Bids" value={stats.assigned} icon="👥" tone="info" />
        </div>
        <div className="col-12 col-sm-6 col-md-3">
          <StatCard title="Bids Recieved" value={stats.quoted} icon="💲" tone="warning" />
        </div>
      </div>

      {/* Main Grid Registry Table */}
      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body">
          {/* Filtering toolbar */}
          <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
            <h5 className="fw-semibold mb-0">Sourcing Registry</h5>
            <FilterBar>
              <SearchBar
                placeholder="Search RFQs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <select
                className="form-select select-field"
                style={{ width: '140px', height: '40px' }}
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              >
                <option value="all">Statuses</option>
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
                style={{ width: '130px', height: '40px' }}
                value={priorityFilter}
                onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
              >
                <option value="all">Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>

              <select
                className="form-select select-field"
                style={{ width: '150px', height: '40px' }}
                value={categoryFilter}
                onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
              >
                <option value="all">All Categories</option>
                <option value="IT & Hardware">IT & Hardware</option>
                <option value="Office Supplies">Office Supplies</option>
                <option value="Logistics & Shipping">Logistics & Shipping</option>
                <option value="Raw Materials">Raw Materials</option>
                <option value="Consulting & Legal">Consulting & Legal</option>
              </select>

              <select
                className="form-select select-field"
                style={{ width: '150px', height: '40px' }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="-created_at">Newest Created</option>
                <option value="created_at">Oldest Created</option>
                <option value="rfq_number">RFQ Number (Asc)</option>
                <option value="-rfq_number">RFQ Number (Desc)</option>
                <option value="title">Title (A-Z)</option>
                <option value="-title">Title (Z-A)</option>
                <option value="deadline">Due Date (Asc)</option>
                <option value="-deadline">Due Date (Desc)</option>
              </select>
            </FilterBar>
          </div>

          {/* Table Container */}
          {loading ? (
            <div className="py-5 text-center">
              <LoadingSpinner label="Fetching RFQs..." />
            </div>
          ) : error ? (
            <div className="alert alert-danger my-3" role="alert">
              {error}
            </div>
          ) : (
            <>
              <DataTable
                columns={[
                  { key: 'rfq_number', label: 'Reference' },
                  { key: 'title', label: 'Title' },
                  { key: 'category', label: 'Category', render: (row) => <span className="badge bg-dark">{row.category}</span> },
                  { key: 'deadline', label: 'Due Date', render: (row) => fmtDate(row.deadline) },
                  { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
                  { key: 'vendor_name', label: 'Assigned Vendors', render: (row) => row.vendor_name || '—' },
                  { key: 'created_by_username', label: 'Officer' },
                  {
                    key: 'actions',
                    label: 'Actions',
                    render: (row) => (
                      <div className="d-flex gap-1 justify-content-end flex-wrap">
                        {/* Compare Quotations — visible when vendors have submitted */}
                        {['quoted', 'comparison_pending', 'assigned', 'approved'].includes(row.status) && (
                          <button
                            className="btn btn-sm btn-outline-primary fw-semibold"
                            title="Compare vendor quotations and select winner"
                            onClick={() => handleOpenComparison(row)}
                          >
                            <i className="bi bi-bar-chart-line me-1"></i>
                            Compare
                          </button>
                        )}
                        <SecondaryButton size="sm" onClick={() => setSelectedRfqId(row.id)}>
                          View Details
                        </SecondaryButton>
                        <SecondaryButton size="sm" onClick={() => handleOpenForm(row)}>
                          Edit
                        </SecondaryButton>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => handleOpenDelete(row)}>
                          Delete
                        </button>
                      </div>
                    ),
                  },
                ]}
                rows={rfqs}
                emptyMessage="No sourcing RFQs found."
              />

              {/* Pagination bar */}
              {totalPages > 1 && (
                <div className="d-flex justify-content-between align-items-center mt-3">
                  <span className="text-muted small">
                    Showing Page {page} of {totalPages} ({count} RFQs total)
                  </span>
                  <div className="d-flex gap-2">
                    <button
                      className="btn btn-sm btn-outline-secondary"
                      disabled={page === 1}
                      onClick={() => setPage((prev) => prev - 1)}
                    >
                      Previous
                    </button>
                    <button
                      className="btn btn-sm btn-outline-secondary"
                      disabled={page === totalPages}
                      onClick={() => setPage((prev) => prev + 1)}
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

      {/* CREATE & EDIT FORM MODAL DRAW OVERLAY */}
      {showFormModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-slate-900 text-white">
                <h5 className="modal-title fw-bold">{formRfqId ? 'Modify Sourcing RFQ' : 'Create Sourcing RFQ'}</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowFormModal(false)}></button>
              </div>
              <form onSubmit={handleFormSubmit}>
                <div className="modal-body p-4">
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label fw-semibold small text-slate-700">RFQ Title *</label>
                      <input
                        type="text"
                        name="title"
                        className={`form-control ${formErrors.title ? 'is-invalid' : ''}`}
                        value={formData.title}
                        onChange={handleFormChange}
                        placeholder="e.g. Ergonomic Office Chairs Procurement"
                      />
                      {formErrors.title && <div className="invalid-feedback">{formErrors.title}</div>}
                    </div>

                    <div className="col-12">
                      <label className="form-label fw-semibold small text-slate-700">Detailed Description</label>
                      <textarea
                        name="description"
                        rows="3"
                        className="form-control"
                        value={formData.description}
                        onChange={handleFormChange}
                        placeholder="Provide specifications, item counts, delivery address details..."
                      />
                    </div>

                    <div className="col-12 col-md-4">
                      <label className="form-label fw-semibold small text-slate-700">Category *</label>
                      <select
                        name="category"
                        className="form-select"
                        value={formData.category}
                        onChange={handleFormChange}
                      >
                        <option value="IT & Hardware">IT & Hardware</option>
                        <option value="Office Supplies">Office Supplies</option>
                        <option value="Logistics & Shipping">Logistics & Shipping</option>
                        <option value="Raw Materials">Raw Materials</option>
                        <option value="Consulting & Legal">Consulting & Legal</option>
                      </select>
                    </div>

                    <div className="col-12 col-md-4">
                      <label className="form-label fw-semibold small text-slate-700">Priority</label>
                      <select
                        name="priority"
                        className="form-select"
                        value={formData.priority}
                        onChange={handleFormChange}
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>

                    <div className="col-12 col-md-4">
                      <label className="form-label fw-semibold small text-slate-700">Due Date *</label>
                      <input
                        type="date"
                        name="deadline"
                        min={getTodayDateString()}
                        className={`form-control ${formErrors.deadline ? 'is-invalid' : ''}`}
                        value={formData.deadline}
                        onChange={handleFormChange}
                      />
                      {formErrors.deadline && <div className="invalid-feedback">{formErrors.deadline}</div>}
                    </div>

                    {/* Multi-Vendor Assignment Checkbox Checklist */}
                    <div className="col-12 mt-4">
                      <label className="form-label fw-semibold small text-slate-700 d-block border-bottom pb-2 mb-2">
                        Assign Active Sourcing Vendors
                      </label>
                      {vendorsLoading ? (
                        <div className="py-2 text-center text-muted small">Loading active vendors...</div>
                      ) : activeVendors.length === 0 ? (
                        <div className="alert alert-warning py-2 small" role="alert">
                          No active vendors registered on the ERP portal. Please verify vendor registry.
                        </div>
                      ) : (
                        <div className="row g-2 overflow-auto" style={{ maxHeight: '180px' }}>
                          {activeVendors.map((vendor) => {
                            const isChecked = formData.assigned_vendors.includes(vendor.id)
                            return (
                              <div key={vendor.id} className="col-12 col-sm-6">
                                <div className={`form-check card p-2 border-1 cursor-pointer transition-colors ${isChecked ? 'bg-primary bg-opacity-10 border-primary border-opacity-30' : 'bg-light'}`} onClick={() => handleVendorCheckboxChange(vendor.id)}>
                                  <input
                                    type="checkbox"
                                    className="form-check-input ms-0 me-2"
                                    checked={isChecked}
                                    onChange={() => {}} // handled by card div click
                                  />
                                  <label className="form-check-label fw-semibold text-slate-800 small cursor-pointer">
                                    {vendor.company_name}
                                  </label>
                                  <span className="d-block text-muted" style={{ fontSize: '0.65rem', marginLeft: '24px' }}>
                                    {vendor.contact_email}
                                  </span>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-top bg-light">
                  <button type="button" className="btn btn-outline-secondary btn-sm px-3" onClick={() => setShowFormModal(false)} disabled={formSubmitting}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm px-4" disabled={formSubmitting}>
                    {formSubmitting ? 'Saving...' : 'Save RFQ'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION OVERLAY */}
      {showDeleteModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}>
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '400px' }}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title fw-bold">Delete RFQ</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowDeleteModal(false)}></button>
              </div>
              <div className="modal-body p-4 text-center">
                <i className="bi bi-exclamation-triangle text-danger fs-1 mb-2 d-block"></i>
                <p className="mb-0">Are you sure you want to permanently delete <strong>{deleteNumber}</strong>?</p>
                <p className="text-muted small mt-1">This operation is irreversible and will remove all submitted bids.</p>
              </div>
              <div className="modal-footer border-top bg-light justify-content-center">
                <button type="button" className="btn btn-outline-secondary btn-sm px-3" onClick={() => setShowDeleteModal(false)} disabled={deleteSubmitting}>
                  Cancel
                </button>
                <button type="button" className="btn btn-danger btn-sm px-3" onClick={handleDeleteSubmit} disabled={deleteSubmitting}>
                  {deleteSubmitting ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageShell>

    {/* Comparison Modal — rendered outside PageShell for full overlay */}
    {compareRfq && (
      <QuotationComparisonModal
        rfqId={compareRfq.id}
        rfqNumber={compareRfq.rfq_number}
        rfqTitle={compareRfq.title}
        onClose={handleCloseComparison}
        onWinnerSelected={handleWinnerSelected}
      />
    )}
  </>
  )
}
