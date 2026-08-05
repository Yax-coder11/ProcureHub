import { useAuth } from '../../context/AuthContext'
import ProfileDropdown from '../ProfileDropdown'

/**
 * Navbar — top application bar.
 * Reads user data from AuthContext. No props required — the layout
 * no longer needs to pass user down as a prop.
 */
function Navbar() {
  const { user } = useAuth()

  // Get user initials for the avatar badge
  const getInitials = () => {
    if (user?.first_name) {
      return `${user.first_name[0]}${user.last_name ? user.last_name[0] : ''}`.toUpperCase()
    }
    return user?.username ? user.username.substring(0, 2).toUpperCase() : 'US'
  }

  return (
    <header 
      className="px-4 d-flex align-items-center justify-content-between select-none animate-fade-in"
      style={{ 
        backgroundColor: '#FFFFFF', 
        borderBottom: '1px solid #E5E7EB',
        height: '64px'
      }}
    >
      {/* Left: Workspace Switcher */}
      <div className="d-flex align-items-center gap-2 cursor-pointer">
        <div 
          className="d-flex align-items-center justify-content-center bg-slate-900 rounded-lg text-white font-bold text-xs"
          style={{ width: '28px', height: '28px', letterSpacing: '0.05em' }}
        >
          PH
        </div>
        <div className="d-flex align-items-center gap-1.5">
          <span className="text-xs font-bold text-slate-800 tracking-wide uppercase">ProcureHub Workspace</span>
          <i className="bi bi-chevron-down text-slate-400" style={{ fontSize: '10px' }} />
        </div>
      </div>

      {/* Center: Centered Global Search (Bloomberg/Mercury style) */}
      <div className="d-flex justify-content-center flex-grow-1">
        <div 
          className="d-none d-md-flex align-items-center justify-content-between px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg cursor-text hover:border-slate-300 transition-colors"
          style={{ width: '260px' }}
        >
          <div className="d-flex align-items-center gap-2 text-slate-400">
            <i className="bi bi-search" style={{ fontSize: '11px' }} />
            <span className="text-xs font-medium">Search workspace...</span>
          </div>
          <kbd className="bg-white border border-slate-200 text-slate-400 rounded px-1.5 py-0.5 text-[9px] font-mono shadow-sm">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right: Notifications, User Initials, & Settings Dropdown */}
      <div className="d-flex align-items-center gap-3">
        {/* Notification Bell */}
        <button 
          className="btn btn-link p-1 text-slate-500 hover:text-slate-800 position-relative border-0 shadow-none"
          title="Notifications"
          type="button"
        >
          <i className="bi bi-bell text-base" />
          <span 
            className="position-absolute rounded-full bg-danger" 
            style={{ 
              width: '6px', 
              height: '6px', 
              top: '6px', 
              right: '6px',
              border: '1px solid #FFFFFF'
            }}
          />
        </button>

        {/* User initials circle avatar */}
        <div 
          className="rounded-full bg-primary bg-opacity-10 text-primary font-bold text-xs d-flex align-items-center justify-content-center"
          style={{ width: '32px', height: '32px', border: '1px solid rgba(37, 99, 235, 0.15)' }}
        >
          {getInitials()}
        </div>

        {/* Profile Dropdown */}
        <ProfileDropdown />
      </div>
    </header>
  )
}

export default Navbar

