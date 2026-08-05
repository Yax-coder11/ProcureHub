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
      className="min-vh-100 w-100 d-flex flex-column flex-md-row" 
      style={{ 
        backgroundColor: '#F8FAFC',
        fontFamily: "'Inter', sans-serif"
      }}
    >
      {/* ── Left Branding Sidebar (40% Desktop, 35% Tablet, Hidden on Mobile) ── */}
      <div 
        className="col-12 col-md-4 col-lg-5 col-xl-4 d-none d-md-flex flex-column justify-content-between p-5 text-white position-relative" 
        style={{ 
          backgroundColor: '#111827',
          borderRight: '1px solid #1E293B',
          zIndex: 2 
        }}
      >
        {/* Subtle Geometric Background Pattern */}
        <div className="position-absolute top-0 start-0 w-100 h-100 opacity-5 select-none pointer-events-none">
          <svg className="w-100 h-100" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="geometricGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#FFFFFF" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#geometricGrid)" />
          </svg>
        </div>

        {/* Top Logo and Header */}
        <div className="position-relative" style={{ zIndex: 3 }}>
          <BrandLogo dark size="28" />
          <div className="text-slate-500 font-bold tracking-wider text-[9px] uppercase mt-1.5" style={{ letterSpacing: '0.08em' }}>
            ENTERPRISE PROCUREMENT ERP
          </div>
          <h2 className="text-white font-extrabold tracking-tight mt-4 mb-3" style={{ fontSize: '28px', lineHeight: '1.25' }}>
            Streamline procurement.<br />Drive enterprise value.
          </h2>
          <p className="text-slate-400 text-[13px] font-normal leading-relaxed">
            ProcureHub helps organizations manage vendors, RFQs, quotations, orders, and invoices in a single, secure platform.
          </p>
        </div>

        {/* Technical Wireframe Blueprint Graphic (Mockup Image 2) */}
        <div className="my-auto d-flex justify-content-center align-items-center" style={{ minHeight: '190px' }}>
          <svg viewBox="0 0 500 320" className="w-100 opacity-90" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ maxWidth: '340px' }}>
            {/* Grid network lines */}
            <g stroke="rgba(37, 99, 235, 0.15)" strokeWidth="1">
              <line x1="50" y1="180" x2="350" y2="30" />
              <line x1="100" y1="230" x2="400" y2="80" strokeDasharray="3,3" />
              <line x1="150" y1="280" x2="450" y2="130" />
              
              <line x1="150" y1="30" x2="50" y2="180" />
              <line x1="250" y1="80" x2="100" y2="230" strokeDasharray="3,3" />
              <line x1="350" y1="130" x2="150" y2="280" />
              <line x1="450" y1="180" x2="250" y2="330" />
            </g>
            <g fill="#2563EB" opacity="0.6">
              <circle cx="200" cy="105" r="2.5" />
              <circle cx="250" cy="130" r="2.5" />
              <circle cx="300" cy="155" r="2.5" />
              <circle cx="150" cy="130" r="2.5" />
            </g>

            {/* Shopping Cart Block (Left) */}
            <g transform="translate(40, 70)">
              <path d="M 35 10 L 70 27.5 L 35 45 L 0 27.5 Z" fill="#0F172A" stroke="rgba(37, 99, 235, 0.4)" strokeWidth="1.2" />
              <path d="M 0 27.5 L 0 57.5 L 35 75 L 35 45 Z" fill="#0F172A" stroke="rgba(37, 99, 235, 0.4)" strokeWidth="1.2" />
              <path d="M 35 45 L 35 75 L 70 57.5 L 70 27.5 Z" fill="#0F172A" stroke="rgba(37, 99, 235, 0.4)" strokeWidth="1.2" />
              <path d="M 22 35 L 26 37 L 34 32 L 42 37 L 38 48 L 26 41" stroke="#60A5FA" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="28" cy="46" r="1.5" fill="#60A5FA" />
              <circle cx="37" cy="51" r="1.5" fill="#60A5FA" />
            </g>

            {/* Columns Chart Block (Center) */}
            <g transform="translate(170, 70)">
              <path d="M 50 15 L 100 40 L 50 65 L 0 40 Z" fill="#0F172A" stroke="rgba(37, 99, 235, 0.4)" strokeWidth="1.2" />
              <path d="M 0 40 L 0 75 L 50 100 L 50 65 Z" fill="#0F172A" stroke="rgba(37, 99, 235, 0.4)" strokeWidth="1.2" />
              <path d="M 50 65 L 50 100 L 100 75 L 100 40 Z" fill="#0F172A" stroke="rgba(37, 99, 235, 0.4)" strokeWidth="1.2" />
              <path d="M 25 45 L 35 50 L 35 35 L 25 30 Z" fill="rgba(96, 165, 250, 0.3)" stroke="#60A5FA" strokeWidth="1.2" />
              <path d="M 42 53 L 52 58 L 52 35 L 42 30 Z" fill="rgba(96, 165, 250, 0.6)" stroke="#60A5FA" strokeWidth="1.2" />
              <path d="M 59 61 L 69 66 L 69 40 L 59 35 Z" fill="#60A5FA" stroke="#60A5FA" strokeWidth="1.2" />
            </g>

            {/* PO Document Block (Top Right) */}
            <g transform="translate(310, 40)">
              <path d="M 35 10 L 70 27.5 L 35 45 L 0 27.5 Z" fill="#0F172A" stroke="rgba(37, 99, 235, 0.4)" strokeWidth="1.2" />
              <path d="M 0 27.5 L 0 57.5 L 35 75 L 35 45 Z" fill="#0F172A" stroke="rgba(37, 99, 235, 0.4)" strokeWidth="1.2" />
              <path d="M 35 45 L 35 75 L 70 57.5 L 70 27.5 Z" fill="#0F172A" stroke="rgba(37, 99, 235, 0.4)" strokeWidth="1.2" />
              <text x="35" y="42" textAnchor="middle" fill="#60A5FA" fontSize="11" fontWeight="bold" fontFamily="monospace">PO</text>
              <line x1="20" y1="48" x2="35" y2="55" stroke="rgba(96, 165, 250, 0.5)" strokeWidth="1.5" />
            </g>

            {/* Invoice Block (Bottom Right) */}
            <g transform="translate(300, 150)">
              <path d="M 35 10 L 70 27.5 L 35 45 L 0 27.5 Z" fill="#0F172A" stroke="rgba(37, 99, 235, 0.4)" strokeWidth="1.2" />
              <path d="M 0 27.5 L 0 57.5 L 35 75 L 35 45 Z" fill="#0F172A" stroke="rgba(37, 99, 235, 0.4)" strokeWidth="1.2" />
              <path d="M 35 45 L 35 75 L 70 57.5 L 70 27.5 Z" fill="#0F172A" stroke="rgba(37, 99, 235, 0.4)" strokeWidth="1.2" />
              <text x="35" y="41" textAnchor="middle" fill="#60A5FA" fontSize="10" fontWeight="bold" fontFamily="monospace">PO</text>
            </g>
          </svg>
        </div>

        {/* Central Platform Benefits */}
        <div className="position-relative mb-5" style={{ zIndex: 3 }}>
          <div className="d-flex flex-column gap-4">
            <div className="d-flex align-items-start gap-3">
              <div 
                className="d-flex align-items-center justify-content-center bg-slate-800 rounded-lg flex-shrink-0"
                style={{ width: '32px', height: '32px', border: '1px solid rgba(255, 255, 255, 0.04)' }}
              >
                <i className="bi bi-file-earmark-text text-blue-400" style={{ fontSize: '14px' }} />
              </div>
              <div>
                <div className="text-white font-semibold text-sm">End-to-End Procurement</div>
                <div className="text-slate-400 text-xs mt-0.5 leading-relaxed">Manage RFQs, quotations, POs, and invoices seamlessly.</div>
              </div>
            </div>

            <div className="d-flex align-items-start gap-3">
              <div 
                className="d-flex align-items-center justify-content-center bg-slate-800 rounded-lg flex-shrink-0"
                style={{ width: '32px', height: '32px', border: '1px solid rgba(255, 255, 255, 0.04)' }}
              >
                <i className="bi bi-people text-blue-400" style={{ fontSize: '14px' }} />
              </div>
              <div>
                <div className="text-white font-semibold text-sm">Stronger Vendor Collaboration</div>
                <div className="text-slate-400 text-xs mt-0.5 leading-relaxed">Work with vendors efficiently and transparently in one place.</div>
              </div>
            </div>

            <div className="d-flex align-items-start gap-3">
              <div 
                className="d-flex align-items-center justify-content-center bg-slate-800 rounded-lg flex-shrink-0"
                style={{ width: '32px', height: '32px', border: '1px solid rgba(255, 255, 255, 0.04)' }}
              >
                <i className="bi bi-bar-chart text-blue-400" style={{ fontSize: '14px' }} />
              </div>
              <div>
                <div className="text-white font-semibold text-sm">Real-Time Visibility</div>
                <div className="text-slate-400 text-xs mt-0.5 leading-relaxed">Track spend, performance, and compliance with real-time analytics.</div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Enterprise Statistics */}
        <div className="position-relative" style={{ zIndex: 3 }}>
          <div className="d-flex justify-content-between align-items-center border-top border-slate-800 pt-4">
            <div className="text-center text-md-start">
              <i className="bi bi-bag text-blue-400 mb-1.5 d-block" style={{ fontSize: '15px' }} />
              <div className="text-white font-extrabold text-base tracking-tight">15,000+</div>
              <div className="text-slate-500 text-[10px] font-bold uppercase mt-0.5" style={{ letterSpacing: '0.05em' }}>Purchase Orders Managed</div>
            </div>
            <div className="text-center text-md-start">
              <i className="bi bi-people text-blue-400 mb-1.5 d-block" style={{ fontSize: '15px' }} />
              <div className="text-white font-extrabold text-base tracking-tight">500+</div>
              <div className="text-slate-500 text-[10px] font-bold uppercase mt-0.5" style={{ letterSpacing: '0.05em' }}>Enterprise Vendors</div>
            </div>
            <div className="text-center text-md-start">
              <i className="bi bi-shield-check text-emerald-400 mb-1.5 d-block" style={{ fontSize: '15px' }} />
              <div className="text-emerald-400 font-extrabold text-base tracking-tight">99.9%</div>
              <div className="text-slate-500 text-[10px] font-bold uppercase mt-0.5" style={{ letterSpacing: '0.05em' }}>Platform Uptime</div>
            </div>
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
        {/* Top-Right Language Selector */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          {/* Logo only visible on mobile at the top */}
          <div className="d-flex d-md-none align-items-center">
            <BrandLogo size="24" />
          </div>
          <div className="d-none d-md-block" />

          <button 
            className="btn btn-sm d-flex align-items-center gap-2 px-3 py-1.5 hover:bg-slate-50"
            style={{ 
              backgroundColor: 'transparent',
              border: '1px solid #E5E7EB',
              color: '#0F172A',
              fontSize: '13px',
              fontWeight: 500,
              borderRadius: '8px',
              transition: 'all 150ms ease'
            }}
            type="button"
          >
            <i className="bi bi-globe text-slate-400" style={{ fontSize: '13px' }} />
            <span>English</span>
            <i className="bi bi-chevron-down text-slate-400" style={{ fontSize: '9px' }} />
          </button>
        </div>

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
                <i 
                  className="bi bi-person position-absolute text-slate-400" 
                  style={{ left: '14px', top: '50%', transform: 'translateY(-50%)', fontSize: '15px' }}
                />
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
                    paddingLeft: '40px',
                    paddingRight: '14px',
                    fontSize: '15px',
                    backgroundColor: '#FFFFFF',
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
                <i 
                  className="bi bi-lock position-absolute text-slate-400" 
                  style={{ left: '14px', top: '50%', transform: 'translateY(-50%)', fontSize: '15px' }}
                />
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
                    paddingLeft: '40px',
                    paddingRight: '40px',
                    fontSize: '15px',
                    backgroundColor: '#FFFFFF',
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
          </form>

          {/* Microsoft Single Sign-On Button */}
          <div className="my-3 text-center position-relative">
            <span className="text-slate-400 text-[11px] bg-white px-2.5 position-relative" style={{ zIndex: 3 }}>
              or continue with
            </span>
            <hr className="position-absolute w-100 start-0 top-50 m-0 border-slate-200" style={{ zIndex: 1 }} />
          </div>

          <button 
            className="btn w-100 d-flex align-items-center justify-content-center border-slate-200 text-slate-700 bg-white" 
            type="button"
            style={{
              height: '48px',
              border: '1px solid #E5E7EB',
              borderRadius: '10px',
              fontSize: '15px',
              fontWeight: 500,
              transition: 'all 150ms ease'
            }}
            onClick={() => alert("Single Sign-On is currently active for authorized enterprise client profiles.")}
          >
            <svg viewBox="0 0 23 23" className="me-2" style={{ width: '18px', height: '18px' }}>
              <rect width="10.5" height="10.5" fill="#F25022" />
              <rect x="11.5" width="10.5" height="10.5" fill="#7FBA00" />
              <rect y="11.5" width="10.5" height="10.5" fill="#00A4EF" />
              <rect x="11.5" y="11.5" width="10.5" height="10.5" fill="#FFB900" />
            </svg>
            <span>Sign in with Microsoft</span>
          </button>

          {/* Secure enterprise authentication card */}
          <div 
            className="mt-4 p-3.5 d-flex align-items-start gap-3.5"
            style={{
              backgroundColor: '#F8FAFC',
              borderRadius: '12px',
              border: '1px solid #F1F5F9'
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
                  256-bit Encrypted
                </span>
                <span className="d-flex align-items-center gap-1">
                  <i className="bi bi-wifi text-slate-400" />
                  Secure Connection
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
