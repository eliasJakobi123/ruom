import { Link } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function RuomError({ linkTo = '/', linkLabel = 'Back to home' }) {
  const { theme } = useTheme()
  return (
    <div className="ruom-error dashboard-wrapper" data-theme={theme} style={styles.wrapper}>
      <div style={styles.iconWrap}>
        <AlertCircle size={40} style={styles.icon} aria-hidden />
      </div>
      <h1 style={styles.headline}>Something went wrong at Ruom</h1>
      <p style={styles.sub}>We couldn’t load this. Please try again later.</p>
      <Link to={linkTo} className="ruom-error-link dashboard-btn-primary" style={styles.link}>
        {linkLabel}
      </Link>
    </div>
  )
}

const styles = {
  wrapper: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--dash-bg)',
    padding: 24,
    gap: 12,
    animation: 'ruomFadeIn 0.4s ease-out',
  },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: '50%',
    backgroundColor: 'var(--dash-border)',
    opacity: 0.5,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  icon: {
    color: 'var(--dash-text-muted)',
  },
  headline: {
    fontSize: '1.35rem',
    fontWeight: 700,
    color: 'var(--dash-text)',
    margin: 0,
    textAlign: 'center',
    letterSpacing: '-0.02em',
  },
  sub: {
    fontSize: '0.95rem',
    color: 'var(--dash-text-muted)',
    margin: 0,
    textAlign: 'center',
    maxWidth: 320,
    lineHeight: 1.5,
  },
  link: {
    marginTop: 16,
    padding: '0.75rem 1.5rem',
    borderRadius: 12,
    fontWeight: 600,
    textDecoration: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
  },
}
