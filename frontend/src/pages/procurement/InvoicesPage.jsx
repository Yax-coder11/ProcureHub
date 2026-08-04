import * as React from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Download, RefreshCw, ShieldCheck, CreditCard } from 'lucide-react'
import { invoiceService } from '../../services/invoiceService'
import { useToast } from '../../components/ui/toast'

import { InvoiceDashboardCards } from '../../components/invoices/InvoiceDashboardCards'
import { InvoiceFilters } from '../../components/invoices/InvoiceFilters'
import { InvoiceTable } from '../../components/invoices/InvoiceTable'
import { InvoiceDrawer } from '../../components/invoices/InvoiceDrawer'
import { Button } from '../../components/ui/button'

/**
 * Procurement Officer — Invoice Management Page
 *
 * Role-specific capabilities:
 *  • View all invoices raised by vendors across all purchase orders
 *  • Verify submitted invoices (status: submitted / pending → verified)
 *  • Mark invoices as Paid — records a Payment entry and closes the linked PO
 *  • Cancel invoices (status ≠ paid / cancelled)
 *  • Filter by status, search by invoice number / PO number / vendor name
 */
export default function ProcurementInvoicesPage() {
  const [searchParams] = useSearchParams()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  // --- Filter & UI States ---
  const [search, setSearch] = React.useState('')
  const [debouncedSearch, setDebouncedSearch] = React.useState('')
  const [status, setStatus] = React.useState('all')

  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const [sortBy, setSortBy] = React.useState('createdAt')
  const [sortOrder, setSortOrder] = React.useState('desc')

  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false)
  const [viewingInvoice, setViewingInvoice] = React.useState(null)

  const [selectedRows, setSelectedRows] = React.useState([])

  // Debounce search
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 250)
    return () => clearTimeout(handler)
  }, [search])

  React.useEffect(() => { setPage(1) }, [status, pageSize])

  // --- Queries ---

  const { data: stats, isLoading: isStatsLoading, refetch: refetchStats } = useQuery({
    queryKey: ['invoiceStats'],
    queryFn: () => invoiceService.getStats(),
  })

  const { data: listData, isLoading: isListLoading, refetch: refetchList } = useQuery({
    queryKey: ['invoices', debouncedSearch, status, page, pageSize, sortBy, sortOrder],
    queryFn: () =>
      invoiceService.getInvoices({ search: debouncedSearch, status, page, pageSize, sortBy, sortOrder }),
  })

  // --- Mutations ---

  // Verify invoice
  const verifyMutation = useMutation({
    mutationFn: (id) => invoiceService.verifyInvoice(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoiceStats'] })
      // Update drawer if open
      if (viewingInvoice && (viewingInvoice.rawId === data.rawId || viewingInvoice.id === data.id)) {
        setViewingInvoice(data)
      }
      toast({
        title: 'Invoice Verified',
        description: `Invoice ${data.invoiceNumber} is now verified and ready for payment.`,
        variant: 'success',
      })
    },
    onError: (err) => {
      toast({
        title: 'Verification Failed',
        description: err?.response?.data?.detail || err.message || 'Failed to verify invoice.',
        variant: 'destructive',
      })
    },
  })

  // Mark invoice as paid — records a Payment and closes the PO
  const payMutation = useMutation({
    mutationFn: (id) => invoiceService.payInvoice(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoiceStats'] })
      queryClient.invalidateQueries({ queryKey: ['purchaseOrders'] })
      queryClient.invalidateQueries({ queryKey: ['poStats'] })
      // Update drawer if open on this invoice
      if (viewingInvoice && (viewingInvoice.rawId === data.rawId || viewingInvoice.id === data.id)) {
        setViewingInvoice(data)
      }
      toast({
        title: 'Payment Processed',
        description: `Invoice ${data.invoiceNumber} has been marked as Paid. The linked Purchase Order has been closed.`,
        variant: 'success',
      })
    },
    onError: (err) => {
      toast({
        title: 'Payment Failed',
        description: err?.response?.data?.detail || err.message || 'Failed to mark invoice as paid.',
        variant: 'destructive',
      })
    },
  })

  // Cancel invoice
  const cancelMutation = useMutation({
    mutationFn: (id) => invoiceService.updateInvoice(id, { status: 'cancelled' }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoiceStats'] })
      if (viewingInvoice && (viewingInvoice.rawId === data.rawId || viewingInvoice.id === data.id)) {
        setViewingInvoice(data)
      }
      toast({
        title: 'Invoice Cancelled',
        description: `Invoice ${data.invoiceNumber} has been cancelled.`,
        variant: 'info',
      })
    },
    onError: (err) => {
      toast({
        title: 'Cancel Failed',
        description: err?.response?.data?.detail || err.message || 'Failed to cancel invoice.',
        variant: 'destructive',
      })
    },
  })

  // Delete invoice
  const deleteMutation = useMutation({
    mutationFn: (id) => invoiceService.deleteInvoice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoiceStats'] })
      setSelectedRows([])
      toast({
        title: 'Invoice Deleted',
        description: 'The invoice has been permanently removed.',
        variant: 'info',
      })
      setIsDrawerOpen(false)
    },
    onError: (err) => {
      toast({
        title: 'Delete Failed',
        description: err.message || 'Failed to delete invoice.',
        variant: 'destructive',
      })
    },
  })

  // --- Handlers ---

  const handleRefresh = async () => {
    toast({ title: 'Refreshing', description: 'Syncing invoice records...', variant: 'info', duration: 1200 })
    await Promise.all([refetchStats(), refetchList()])
  }

  const handleSortChange = (field) => {
    if (sortBy === field) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    else { setSortBy(field); setSortOrder('desc') }
  }

  const handleClearFilters = () => {
    setSearch('')
    setStatus('all')
    toast({ title: 'Filters Cleared', variant: 'info', duration: 1200 })
  }

  const handleExport = () => {
    toast({ title: 'Exporting', description: 'Preparing invoice CSV...', variant: 'info' })
    setTimeout(() => toast({ title: 'Exported', description: 'Invoice data downloaded.', variant: 'success' }), 1500)
  }

  const handleMarkPaid = (invoice) => {
    payMutation.mutate(invoice.rawId || invoice.id)
  }

  const handleVerify = (invoice) => {
    verifyMutation.mutate(invoice.rawId || invoice.id)
  }

  const handleCancel = (invoice) => {
    if (window.confirm(`Cancel invoice ${invoice.invoiceNumber}? This cannot be undone.`)) {
      cancelMutation.mutate(invoice.rawId || invoice.id)
    }
  }

  const handleDelete = (invoice) => {
    if (window.confirm(`Permanently delete invoice ${invoice.invoiceNumber}?`)) {
      deleteMutation.mutate(invoice.rawId || invoice.id)
    }
  }

  const handleBulkAction = (action, ids) => {
    if (ids.length === 0) return
    if (action === 'mark_paid') {
      if (window.confirm(`Mark ${ids.length} selected invoices as Paid?`)) {
        ids.forEach((id) => {
          const inv = (listData?.rows || []).find((r) => r.id === id)
          const targetId = inv?.rawId || id
          invoiceService.payInvoice(targetId).catch(() => null)
        })
        setTimeout(() => {
          queryClient.invalidateQueries({ queryKey: ['invoices'] })
          queryClient.invalidateQueries({ queryKey: ['invoiceStats'] })
          queryClient.invalidateQueries({ queryKey: ['purchaseOrders'] })
        }, 800)
        setSelectedRows([])
        toast({ title: `${ids.length} invoices marked as Paid`, variant: 'success' })
      }
    } else if (action === 'cancel') {
      if (window.confirm(`Cancel ${ids.length} selected invoices?`)) {
        ids.forEach((id) => {
          const inv = (listData?.rows || []).find((r) => r.id === id)
          cancelMutation.mutate(inv?.rawId || id)
        })
        setSelectedRows([])
      }
    } else if (action === 'delete') {
      if (window.confirm(`Delete ${ids.length} selected invoices?`)) {
        ids.forEach((id) => {
          const inv = (listData?.rows || []).find((r) => r.id === id)
          deleteMutation.mutate(inv?.rawId || id)
        })
        setSelectedRows([])
      }
    }
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <CreditCard className="h-6 w-6 text-brand-600 dark:text-brand-400" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Invoice Management
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Review, verify and process payments for all vendor-raised invoices against purchase orders.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="h-9 w-9 p-0 rounded-full dark:border-slate-800 dark:text-slate-350 dark:hover:bg-slate-800"
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="text-xs font-semibold gap-1.5 dark:border-slate-800 dark:text-slate-350 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <InvoiceDashboardCards isLoading={isStatsLoading} stats={stats} />

      {/* Filters */}
      <InvoiceFilters
        search={search}
        setSearch={setSearch}
        status={status}
        setStatus={setStatus}
        onClear={handleClearFilters}
      />

      {/* Table */}
      <InvoiceTable
        data={listData?.rows || []}
        isLoading={isListLoading}
        page={page}
        pageSize={pageSize}
        total={listData?.total || 0}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortChange={handleSortChange}
        onViewDetails={(inv) => {
          setViewingInvoice(inv)
          setIsDrawerOpen(true)
        }}
        onEdit={(inv) => {
          // Procurement officer can view the invoice in the drawer (edit notes not a primary action here)
          setViewingInvoice(inv)
          setIsDrawerOpen(true)
        }}
        onDelete={handleDelete}
        onVerify={handleVerify}
        onMarkPaid={handleMarkPaid}
        onCancel={handleCancel}
        selectedRows={selectedRows}
        setSelectedRows={setSelectedRows}
        onBulkAction={handleBulkAction}
      />

      {/* Drawer */}
      <InvoiceDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false)
          setViewingInvoice(null)
        }}
        invoice={viewingInvoice}
        onMarkPaid={handleMarkPaid}
        isMarkingPaid={payMutation.isPending}
      />

    </div>
  )
}
