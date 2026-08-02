import * as React from 'react'
import { Plus } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { paymentService } from '../../services/paymentService'
import { PaymentDashboardCards } from '../../components/payments/PaymentDashboardCards'
import { PaymentFilters } from '../../components/payments/PaymentFilters'
import { PaymentTable } from '../../components/payments/PaymentTable'
import { PaymentForm } from '../../components/payments/PaymentForm'
import { PaymentDrawer } from '../../components/payments/PaymentDrawer'
import { Button } from '../../components/ui/button'
import { useToast } from '../../components/ui/toast'

export default function PaymentsPage() {
  const { toast } = useToast()
  const queryClient = useQueryClient()

  // State
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const [search, setSearch] = React.useState('')
  const [status, setStatus] = React.useState('all')
  const [paymentMethod, setPaymentMethod] = React.useState('all')
  const [sortBy, setSortBy] = React.useState('created_at')
  const [sortOrder, setSortOrder] = React.useState('desc')

  const [isFormOpen, setIsFormOpen] = React.useState(false)
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false)
  const [viewingPayment, setViewingPayment] = React.useState(null)

  // 1. Fetch Payments List
  const { data: listData, isLoading: isListLoading } = useQuery({
    queryKey: ['payments', page, pageSize, search, status, paymentMethod, sortBy, sortOrder],
    queryFn: () => paymentService.getPayments({
      search,
      status,
      payment_method: paymentMethod,
      page,
      pageSize,
    }),
  })

  // 2. Fetch Stats
  const { data: stats, isLoading: isStatsLoading } = useQuery({
    queryKey: ['paymentStats'],
    queryFn: () => paymentService.getStats(),
  })

  // 3. Create Payment Mutation
  const createMutation = useMutation({
    mutationFn: (newPay) => paymentService.createPayment(newPay),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
      queryClient.invalidateQueries({ queryKey: ['paymentStats'] })
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      toast({
        title: 'Payment Recorded',
        description: `Payment ${data.paymentNumber} of ₹${data.amount.toLocaleString('en-IN')} recorded successfully.`,
        variant: 'success',
      })
      setIsFormOpen(false)
    },
    onError: (err) => {
      const errMsg = err?.response?.data?.amount?.[0] || err?.response?.data?.invoice?.[0] || err?.response?.data?.detail || err.message || 'Failed to record payment.'
      toast({
        title: 'Payment Failed',
        description: errMsg,
        variant: 'destructive',
      })
    },
  })

  // 4. Cancel/Delete Payment Mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => paymentService.deletePayment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
      queryClient.invalidateQueries({ queryKey: ['paymentStats'] })
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      toast({
        title: 'Payment Cancelled',
        description: 'Payment record has been removed.',
        variant: 'success',
      })
    },
    onError: (err) => {
      toast({
        title: 'Action Failed',
        description: err.message || 'Failed to cancel payment.',
        variant: 'destructive',
      })
    },
  })

  const handleClearFilters = () => {
    setSearch('')
    setStatus('all')
    setPaymentMethod('all')
    setPage(1)
  }

  const handleSortChange = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('asc')
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payment Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Record payments for verified invoices, track transaction history, and manage clearance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="primary" size="sm" onClick={() => setIsFormOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Record Payment
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <PaymentDashboardCards isLoading={isStatsLoading} stats={stats} />

      {/* Search & Filters */}
      <PaymentFilters
        search={search}
        setSearch={setSearch}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        status={status}
        setStatus={setStatus}
        onClear={handleClearFilters}
      />

      {/* Table */}
      <PaymentTable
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
        onViewDetails={(p) => {
          setViewingPayment(p)
          setIsDrawerOpen(true)
        }}
        onDelete={(p) => deleteMutation.mutate(p.rawId || p.id)}
      />

      {/* Slide-out Drawer */}
      <PaymentDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false)
          setViewingPayment(null)
        }}
        payment={viewingPayment}
      />

      {/* Record Payment Form Modal */}
      <PaymentForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={(data) => createMutation.mutate(data)}
      />
    </div>
  )
}
