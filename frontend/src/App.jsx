import { Routes, Route } from 'react-router-dom'

// ── Auth pages ────────────────────────────────────────────────────────────
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import LandingPage from './pages/LandingPage'

// ── Shared dashboard (one component, three roles) ─────────────────────────
import DashboardPage from './pages/DashboardPage'

// ── Procurement Officer pages ─────────────────────────────────────────────
import RfqsPage from './pages/procurement/RfqsPage'
import OrdersPage from './pages/procurement/OrdersPage'
import ProcVendorsPage from './pages/procurement/VendorsPage'
import ProcQuotationsPage from './pages/procurement/QuotationsPage'
import ProcPOsPage from './pages/procurement/PurchaseOrdersPage'
import ProcInvoicesPage from './pages/procurement/InvoicesPage'
import ProcPaymentsPage from './pages/procurement/PaymentsPage'

// ── Manager pages ─────────────────────────────────────────────────────────
import ApprovalsPage from './pages/manager/ApprovalsPage'
import ReportsPage from './pages/manager/ReportsPage'

// ── Vendor pages ──────────────────────────────────────────────────────────
import CatalogPage from './pages/vendor/CatalogPage'
import VendorOrdersPage from './pages/vendor/OrdersPage'
import VendorRfqsPage from './pages/vendor/RfqsPage'
import VendorQuotationsPage from './pages/vendor/QuotationsPage'
import VendorPOsPage from './pages/vendor/PurchaseOrdersPage'
import VendorInvoicesPage from './pages/vendor/InvoicesPage'
import VendorPaymentsPage from './pages/vendor/PaymentsPage'
import VendorProfilePage from './pages/vendor/ProfilePage.tsx'

// ── Route guard (auth + role) — single component for both concerns ────────
import ProtectedRoute from './routes/ProtectedRoute'

// ── Layout ────────────────────────────────────────────────────────────────
import DashboardLayout from './layouts/DashboardLayout'

function App() {
  return (
    <Routes>
      {/* ── Public routes ─────────────────────────────────────────── */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* ── Protected routes — require valid JWT ─────────────────── */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>

          {/* ── Procurement Officer ──────────────────────────────── */}
          <Route element={<ProtectedRoute allowedRoles={['procurement_officer']} />}>
            <Route path="/procurement/dashboard" element={<DashboardPage />} />
            <Route path="/procurement/vendors" element={<ProcVendorsPage />} />
            <Route path="/procurement/rfqs" element={<RfqsPage />} />
            <Route path="/procurement/quotations" element={<ProcQuotationsPage />} />
            <Route path="/procurement/purchase-orders" element={<ProcPOsPage />} />
            <Route path="/procurement/invoices" element={<ProcInvoicesPage />} />
            <Route path="/procurement/payments" element={<ProcPaymentsPage />} />
            <Route path="/procurement/orders" element={<OrdersPage />} />
            <Route path="/procurement/reports" element={<ReportsPage />} />
          </Route>

          {/* ── Manager ─────────────────────────────────────────── */}
          <Route element={<ProtectedRoute allowedRoles={['manager']} />}>
            <Route path="/manager/dashboard" element={<DashboardPage />} />
            <Route path="/manager/approvals" element={<ApprovalsPage />} />
            <Route path="/manager/reports" element={<ReportsPage />} />
          </Route>

          {/* ── Vendor ──────────────────────────────────────────── */}
          <Route element={<ProtectedRoute allowedRoles={['vendor']} />}>
            <Route path="/vendor/dashboard" element={<DashboardPage />} />
            <Route path="/vendor/rfqs" element={<VendorRfqsPage />} />
            <Route path="/vendor/quotations" element={<VendorQuotationsPage />} />
            <Route path="/vendor/purchase-orders" element={<VendorPOsPage />} />
            <Route path="/vendor/invoices" element={<VendorInvoicesPage />} />
            <Route path="/vendor/payments" element={<VendorPaymentsPage />} />
            <Route path="/vendor/profile" element={<VendorProfilePage />} />
            <Route path="/vendor/catalog" element={<CatalogPage />} />
            <Route path="/vendor/orders" element={<VendorOrdersPage />} />
          </Route>

        </Route>
      </Route>
    </Routes>
  )
}

export default App
