import { Link, useLocation } from 'react-router-dom'
import { Home, Inbox, Package, Star, Target, User, Menu, X } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useHasUnreadInbox } from '../lib/hooks'

const navConfig = [
  { path: '/dashboard', label: 'Home', icon: <Home size={22} /> },
  { path: '/dashboard/inbox', label: 'Inbox', icon: <Inbox size={22} />, showBadgeWhenUnread: true },
  { path: '/dashboard/ruoms', label: 'My Ruoms', icon: <Package size={22} /> },
  { path: '/dashboard/favorites', label: 'Favorites', icon: <Star size={22} /> },
  { type: 'divider' },
  { path: '/dashboard/mastery', label: 'Ruom Mastery', icon: <Target size={22} /> },
  { type: 'divider' },
  { path: '/dashboard/profile', label: 'Profile', icon: <User size={22} /> },
]

export default function Sidebar({ open = false, onClose, onOpenChange }) {
  const location = useLocation()
  const { theme } = useTheme()
  const hasUnreadInbox = useHasUnreadInbox()
  const logoSrc = theme === 'light' ? '/ruomlogowhitemode.png' : '/ruomlogodarkmode-removebg-preview.png'

  const handleNavClick = () => {
    if (open && onClose) onClose()
  }

  return (
    <>
      <button
        type="button"
        className="dashboard-hamburger"
        style={styles.hamburger}
        onClick={() => onOpenChange?.(!open)}
        aria-label={open ? 'Close menu' : 'Open menu'}
      >
        {open ? <X size={24} /> : <Menu size={24} />}
      </button>
      <aside className={`dashboard-sidebar ${open ? 'open' : ''}`} style={styles.sidebar}>
        <img src={logoSrc} alt="Ruom" style={styles.logo} />
        <nav style={styles.nav}>
        {navConfig.map((item, index) => {
          if (item.type === 'divider') {
            return <hr key={`divider-${index}`} style={styles.divider} />
          }
          const isActive = location.pathname === item.path
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={handleNavClick}
              style={{
                ...styles.navItem,
                ...(isActive ? styles.navItemActive : {}),
              }}
            >
              <span style={styles.navIcon}>{item.icon}</span>
              <span style={styles.navLabel}>{item.label}</span>
              {item.showBadgeWhenUnread && hasUnreadInbox && (
                <span style={styles.badge} aria-label="Unread" />
              )}
            </Link>
          )
        })}
      </nav>
    </aside>
    </>
  )
}

const styles = {
  hamburger: {
    display: 'none',
    position: 'fixed',
    top: 24,
    left: 24,
    zIndex: 102,
    width: 44,
    height: 44,
    padding: 0,
    border: '1px solid var(--dash-border)',
    borderRadius: 12,
    backgroundColor: 'var(--dash-card)',
    color: 'var(--dash-text)',
    cursor: 'pointer',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
  },
  sidebar: {
    position: 'fixed',
    top: 24,
    left: 24,
    bottom: 24,
    width: 220,
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 16,
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    zIndex: 100,
  },
  logo: {
    height: 52,
    width: 'auto',
    objectFit: 'contain',
    marginBottom: '2rem',
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  divider: {
    border: 'none',
    borderTop: '1px solid var(--dash-border)',
    margin: '0.5rem 0',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem 1rem',
    borderRadius: 10,
    color: 'var(--dash-text-muted)',
    transition: 'all 0.2s',
    position: 'relative',
  },
  navIcon: {
    display: 'flex',
    alignItems: 'center',
    flexShrink: 0,
    color: 'var(--dash-text)',
  },
  navLabel: {
    flex: 1,
  },
  navItemActive: {
    backgroundColor: 'var(--dash-accent-hover)',
    color: 'var(--dash-text)',
    fontWeight: 500,
  },
  badge: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    backgroundColor: 'var(--dash-text)',
    flexShrink: 0,
  },
}
