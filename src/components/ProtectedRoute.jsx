import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import DashboardLoadingScreen from './DashboardLoadingScreen'

export default function ProtectedRoute({ children, useDashboardShell = false }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return useDashboardShell ? <DashboardLoadingScreen /> : (
      <div style={styles.fallback}>
        <div className="ruom-loading-spinner" style={styles.spinner} />
        <p style={styles.text}>Loading…</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />
  }

  return children
}

const styles = {
  fallback: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    backgroundColor: 'var(--dash-bg, #f8fafc)',
    color: 'var(--dash-text-muted, #64748b)',
  },
  spinner: {
    width: 40,
    height: 40,
    border: '3px solid var(--dash-border, #e2e8f0)',
    borderTopColor: 'var(--dash-accent, #3a86ff)',
    borderRadius: '50%',
    animation: 'ruomSpin 0.7s linear infinite',
  },
  text: {
    margin: 0,
    fontSize: '0.95rem',
  },
}
