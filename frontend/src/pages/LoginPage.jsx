import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getDashboardPath } from '../utils/roleRoutes'

// ── Custom Isometric Logo Component ──
function BrandLogo({ dark = false, size = '32' }) {
  const textColor = dark ? '#FFFFFF' : '#0F172A'
  return (
    <div className="d-flex align-items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Left face */}
        <path d="M 15 30 L 50 50 L 50 85 L 15 65 Z" fill="#2563EB" />
        {/* Right face */}
        <path d="M 50 50 L 85 30 L 85 65 L 50 85 Z" fill="#3B82F6" />
        {/* Top face */}
        <path d="M 50 15 L 85 30 L 50 50 L 15 30 Z" fill="#60A5FA" opacity="0.85" />
        {/* Inner float cube (Top face) */}
        <path d="M 50 35 L 65 41 L 50 47 L 35 41 Z" fill="#1D4ED8" />
        {/* Inner float cube (Left face) */}
        <path d="M 35 41 L 50 47 L 50 56 L 35 50 Z" fill="#1E40AF" />
        {/* Inner float cube (Right face) */}
        <path d="M 50 47 L 65 41 L 65 50 L 50 56 Z" fill="#1D4ED8" opacity="0.9" />
      </svg>
      <span className="fw-bold tracking-tight uppercase" style={{ fontSize: '20px', color: textColor, letterSpacing: '-0.02em' }}>
        ProcureHub
      </span>
    </div>
  )
}

function LoginPage() {
  const navigate   = useNavigate()
  const location   = useLocation()
  const { login }  = useAuth()

  const [form, setForm]                 = useState({ username: '', password: '' })
  const [error, setError]               = useState('')
  const [loading, setLoading]           = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const intendedPath = location.state?.from?.pathname || null

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.')
      setLoading(false)
      return
    }

    try {
      const user = await login(form.username, form.password)
      const destination = intendedPath || getDashboardPath(user?.role)
      navigate(destination, { replace: true })
    } catch (err) {
      const detail = err.response?.data
      const message =
        detail?.detail ||
        detail?.non_field_errors?.[0] ||
        'Unable to sign in. Please check your credentials.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div 
      className="min-vh-100 w-100 d-flex flex-column flex-md-row text-white position-relative overflow-x-hidden" 
      style={{ 
        background: '#0F172A', // Outer dark frame
        fontFamily: "'Inter', sans-serif"
      }}
    >
      {/* ── Left Branding Sidebar (40% Desktop, 35% Tablet, Hidden on Mobile) ── */}
      <div 
        className="col-12 col-md-4 col-lg-5 col-xl-4 d-none d-md-flex flex-column justify-content-between p-5 position-relative" 
        style={{ 
          backgroundColor: '#111827',
          borderRight: '1px solid rgba(255, 255, 255, 0.03)',
          zIndex: 2 
        }}
      >
        {/* Background Grid Pattern Overlay */}
        <div className="position-absolute top-0 start-0 w-100 h-100 select-none pointer-events-none opacity-10">
          <svg className="w-100 h-100" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="loginGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(37, 99, 235, 0.15)" strokeWidth="1" />
                <circle cx="40" cy="40" r="1.5" fill="rgba(37, 99, 235, 0.3)" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#loginGrid)" />
          </svg>
        </div>

        {/* Top Header Logo */}
        <div className="position-relative" style={{ zIndex: 3 }}>
          <BrandLogo dark size="28" />
          <div className="text-slate-500 font-bold tracking-wider text-[9px] uppercase mt-1.5" style={{ letterSpacing: '0.08em' }}>
            ENTERPRISE PROCUREMENT ERP
          </div>
        </div>

        {/* Short product statement */}
        <div className="position-relative mt-4" style={{ zIndex: 3 }}>
          <h2 className="text-white font-extrabold tracking-tight mt-1 mb-2.5" style={{ fontSize: '26px', lineHeight: '1.25' }}>
            Streamline procurement.<br />Drive enterprise value.
          </h2>
          <p className="text-slate-400 text-xs font-normal leading-relaxed">
            ProcureHub helps organizations manage vendors, RFQs, quotations, orders, and invoices in a single, secure platform.
          </p>
        </div>

        {/* Procurement Illustration */}
        <div 
          className="my-auto d-flex justify-content-center align-items-center position-relative overflow-hidden py-4" 
          style={{ 
            minHeight: '220px',
            zIndex: 3
          }}
        >
          <img 
            src="/images/procurement_illustration.png" 
            alt="Procurement Workflow"
            className="img-fluid select-none pointer-events-none"
            style={{ 
              maxWidth: '65%', 
              height: 'auto', 
              opacity: 0.88,
              objectFit: 'contain'
            }}
          />
        </div>

        {/* Three platform benefits */}
        <div className="d-flex flex-column gap-3 mb-4 position-relative" style={{ zIndex: 3 }}>
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-check-lg text-emerald-500" style={{ fontSize: '15px' }} />
            <span className="text-slate-300 text-xs font-semibold">Manage Procurement</span>
          </div>
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-check-lg text-emerald-500" style={{ fontSize: '15px' }} />
            <span className="text-slate-300 text-xs font-semibold">Compare Vendor Quotes</span>
          </div>
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-check-lg text-emerald-500" style={{ fontSize: '15px' }} />
            <span className="text-slate-300 text-xs font-semibold">Purchase Order Automation</span>
          </div>
        </div>

        {/* Small enterprise statistics */}
        <div className="d-flex justify-content-between align-items-center border-top border-slate-800 pt-3.5 mb-2 position-relative" style={{ zIndex: 3 }}>
          <div>
            <div className="text-white font-extrabold text-sm tracking-tight">15,000+</div>
            <div className="text-slate-500 text-[9px] font-bold uppercase mt-0.5" style={{ letterSpacing: '0.05em' }}>POs Managed</div>
          </div>
          <div>
            <div className="text-white font-extrabold text-sm tracking-tight">500+</div>
            <div className="text-slate-500 text-[9px] font-bold uppercase mt-0.5" style={{ letterSpacing: '0.05em' }}>Enterprise Vendors</div>
          </div>
          <div>
            <div className="text-emerald-500 font-extrabold text-sm tracking-tight">99.9%</div>
            <div className="text-slate-500 text-[9px] font-bold uppercase mt-0.5" style={{ letterSpacing: '0.05em' }}>Platform Uptime</div>
          </div>
        </div>
      </div>

      {/* ── Right Authentication Panel (60% Desktop, 65% Tablet, 100% Mobile) ── */}
      <div 
        className="col-12 col-md-8 col-lg-7 col-xl-8 d-flex flex-column justify-content-between p-4 p-md-5" 
        style={{ 
          backgroundColor: '#FFFFFF',
          zIndex: 2 
        }}
      >
        {/* Mobile Header Logo */}
        <div className="d-flex d-md-none align-items-center mb-4">
          <BrandLogo size="24" />
        </div>
        <div className="d-none d-md-block" />

        {/* Vertically Centered Form Box */}
        <div className="my-auto mx-auto w-100" style={{ maxWidth: '420px' }}>
          {/* logo mark centered on top of form */}
          <div className="mb-4 text-center text-md-start">
            <BrandLogo size="32" />
          </div>

          <div className="mb-4 text-center text-md-start">
            <h1 className="text-slate-900 font-bold tracking-tight m-0" style={{ fontSize: '36px', fontWeight: 700, letterSpacing: '-0.015em' }}>
              Welcome back
            </h1>
            <p className="text-slate-500 font-normal mt-2 mb-4" style={{ fontSize: '16px' }}>
              Sign in to your ProcureHub workspace
            </p>
          </div>

          <form onSubmit={handleSubmit} className="needs-validation" noValidate>
            {error && (
              <div className="alert alert-danger border-danger border-opacity-20 bg-red-50 text-red-700 d-flex align-items-center gap-2 p-3 text-xs mb-4 rounded-lg">
                <i className="bi bi-exclamation-octagon-fill" />
                <span>{error}</span>
              </div>
            )}

            {/* Username Field */}
            <div className="mb-3.5">
              <label className="form-label text-slate-700 font-medium text-[14px] mb-1.5">Username</label>
              <div className="position-relative">
                <input
                  className="form-control w-100"
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  autoComplete="username"
                  required
                  placeholder="officer1@procurehub.com"
                  style={{
                    height: '48px',
                    paddingLeft: '16px',
                    paddingRight: '14px',
                    fontSize: '15px',
                    backgroundColor: '#F8FAFC',
                    borderColor: '#E5E7EB',
                    color: '#0F172A',
                    borderRadius: '10px',
                    transition: 'all 150ms ease'
                  }}
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="mb-3.5">
              <label className="form-label text-slate-700 font-medium text-[14px] mb-1.5">Password</label>
              <div className="position-relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-control w-100"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                  placeholder="••••••••••••"
                  style={{
                    height: '48px',
                    paddingLeft: '16px',
                    paddingRight: '40px',
                    fontSize: '15px',
                    backgroundColor: '#F8FAFC',
                    borderColor: '#E5E7EB',
                    color: '#0F172A',
                    borderRadius: '10px',
                    transition: 'all 150ms ease'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="btn btn-link position-absolute p-1 text-slate-400 hover:text-slate-700 border-0 shadow-none"
                  style={{ right: '12px', top: '50%', transform: 'translateY(-50%)' }}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} style={{ fontSize: '14px' }} />
                </button>
              </div>
            </div>

            {/* Checkbox and Forgot row */}
            <div className="d-flex justify-content-between align-items-center mb-4">
              <label className="d-flex align-items-center gap-2 cursor-pointer text-slate-600 text-xs select-none">
                <input 
                  type="checkbox" 
                  className="rounded border-slate-300"
                  style={{ width: '14px', height: '14px', accentColor: '#2563EB' }}
                />
                <span>Remember me</span>
              </label>
              <Link 
                to="/forgot-password" 
                className="text-blue-600 font-medium text-decoration-none hover:underline"
                style={{ fontSize: '12px' }}
              >
                Forgot password?
              </Link>
            </div>

            {/* Submit CTA Button */}
            <button 
              className="btn w-100 d-flex align-items-center justify-content-center text-white" 
              type="submit" 
              disabled={loading}
              style={{
                height: '48px',
                backgroundColor: '#2563EB',
                fontSize: '16px',
                fontWeight: 500,
                borderRadius: '10px',
                border: 'none',
                transition: 'all 150ms ease'
              }}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                  Signing in…
                </>
              ) : (
                'Sign In'
              )}
            </button>

            {/* Secondary Create Account Button */}
            <button 
              type="button"
              onClick={() => navigate('/signup')}
              className="btn w-100 d-flex align-items-center justify-content-center mt-3" 
              style={{
                height: '48px',
                backgroundColor: 'transparent',
                border: '1px solid #E5E7EB',
                color: '#0F172A',
                fontSize: '16px',
                fontWeight: 500,
                borderRadius: '10px',
                transition: 'all 150ms ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F8FAFC'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              Create Account
            </button>
          </form>

          {/* Secure enterprise authentication card */}
          <div 
            className="mt-4 p-3.5 d-flex align-items-start gap-3.5"
            style={{
              backgroundColor: '#F8FAFC',
              borderRadius: '12px',
              border: '1px solid #E5E7EB'
            }}
          >
            <div 
              className="d-flex align-items-center justify-content-center bg-blue-50 rounded-full flex-shrink-0"
              style={{ width: '36px', height: '36px' }}
            >
              <i className="bi bi-shield-lock text-blue-600" style={{ fontSize: '16px' }} />
            </div>
            <div>
              <div className="text-slate-800 font-bold text-xs">Secure enterprise authentication</div>
              <div className="text-slate-500 text-[10px] d-flex flex-wrap gap-x-2.5 mt-1 font-semibold select-none">
                <span className="d-flex align-items-center gap-1">
                  <i className="bi bi-check2 text-emerald-600" />
                  SOC 2 Compliant
                </span>
                <span className="d-flex align-items-center gap-1">
                  <i className="bi bi-lock text-slate-400" />
                  256-bit encrypted connection
                </span>
                <span className="d-flex align-items-center gap-1">
                  <i className="bi bi-clock text-slate-400" />
                  Last updated security standards
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="text-center mt-5">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center border-top border-slate-100 pt-3 text-slate-400 text-[11px] font-semibold gap-2">
            <div className="d-flex align-items-center gap-2">
              <Link to="/privacy" className="text-slate-400 text-decoration-none hover:text-slate-700">Privacy Policy</Link>
              <span className="text-slate-300">•</span>
              <Link to="/terms" className="text-slate-400 text-decoration-none hover:text-slate-700">Terms of Service</Link>
              <span className="text-slate-300">•</span>
              <a href="mailto:support@procurehub.com" className="text-slate-400 text-decoration-none hover:text-slate-700">Support</a>
            </div>
            <div className="d-flex align-items-center gap-2.5">
              <span>© 2026 ProcureHub. All rights reserved.</span>
              <span className="text-slate-300">|</span>
              <span>v2.4.1</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
