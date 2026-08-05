import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

/**
 * Sidebar — dynamic, grouped, and premium.
 *
 * Props:
 *   user       – current user object from AuthContext
 *   menuItems  – Array<{ label: string, icon: string, path: string }>
 *                Populated from /api/dashboard/ response (sidebar field).
 */
function Sidebar({ user, menuItems = [] }) {
  const navigate      = useNavigate()
  const { logout }    = useAuth()

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  const roleLabel = user?.role
    ? user.role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : 'User'

  // Categorize navigation links dynamically for a clean structural hierarchy
  const categorized = {
    MAIN: [],
    PROCUREMENT: [],
    FINANCE: [],
    ANALYTICS: [],
    SYSTEM: [],
  }

  menuItems.forEach((item) => {
    const label = item.label.toLowerCase()
    if (label.includes('dashboard') || label.includes('profile')) {
      categorized.MAIN.push(item)
    } else if (
      label.includes('vendor') ||
      label.includes('rfq') ||
      label.includes('quotation') ||
      label.includes('purchase order') ||
      label.includes('catalog') ||
      label.includes('order')
    ) {
      categorized.PROCUREMENT.push(item)
    } else if (label.includes('invoice') || label.includes('payment')) {
      categorized.FINANCE.push(item)
    } else if (label.includes('report')) {
      categorized.ANALYTICS.push(item)
    } else {
      // e.g. Users, Settings, Activity Logs
      categorized.SYSTEM.push(item)
    }
  })

  const renderSkeletons = () => (
    <div className="d-flex flex-column gap-2 px-3 mt-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg bg-white bg-opacity-5 animate-pulse"
          style={{ height: '36px' }}
        />
      ))}
    </div>
  )

  return (
    <aside
      className="d-flex flex-column text-[#94A3B8] flex-shrink-0 select-none"
      style={{ 
        width: '260px', 
        minHeight: '100vh', 
        backgroundColor: '#090D16', 
        borderRight: '1px solid rgba(255, 255, 255, 0.05)'
      }}
    >
      {/* Brand Header & Dynamic Status Pulse */}
      <div className="p-4 border-bottom border-white border-opacity-5 d-flex align-items-center justify-content-between" style={{ height: '64px' }}>
        <div>
          <h5 className="mb-0 fw-bold text-white tracking-widest text-sm uppercase" style={{ letterSpacing: '0.15em' }}>ProcureHub</h5>
          <div className="text-[10px] text-white-50 uppercase tracking-widest mt-1 font-semibold">{roleLabel}</div>
        </div>
        <span className="w-2 h-2 rounded-full bg-success ring-4 ring-success/10 animate-pulse"></span>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-grow-1 py-4 px-3 d-flex flex-column gap-4" style={{ overflowY: 'auto' }}>
        {menuItems.length === 0 ? renderSkeletons() : (
          Object.entries(categorized).map(([sectionName, items]) => {
            if (items.length === 0) return null
            return (
              <div key={sectionName} className="d-flex flex-column gap-1">
                <span className="text-[9px] font-bold tracking-[0.2em] text-white-50 opacity-40 uppercase px-3 mb-2">
                  {sectionName}
                </span>
                {items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `d-flex align-items-center gap-3 text-decoration-none rounded-lg px-3 py-2 text-xs font-semibold ${
                        isActive ? 'sidebar-link-active' : 'sidebar-link-inactive'
                      }`
                    }
                  >
                    <i className={`bi ${item.icon}`} style={{ fontSize: '0.95rem', width: '1.2rem' }} />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            )
          })
        )}
      </nav>

      {/* Logout button */}
      <div className="p-3 border-top border-white border-opacity-5">
        <button
          className="btn btn-sm w-100 d-flex align-items-center justify-content-center gap-2 border-white/10 text-white-50 hover:bg-danger hover:text-white"
          onClick={handleLogout}
          type="button"
          style={{ 
            fontSize: '11px', 
            border: '1px solid rgba(255, 255, 255, 0.08)', 
            borderRadius: '8px',
            backgroundColor: 'transparent',
            padding: '8px 0'
          }}
        >
          <i className="bi bi-box-arrow-right" />
          <span className="uppercase tracking-widest font-bold">Sign Out</span>
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
