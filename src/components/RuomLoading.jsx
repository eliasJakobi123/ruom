import { Package } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function RuomLoading() {
  const { theme } = useTheme()
  return (
    <div className="ruom-loading dashboard-wrapper" data-theme={theme} style={styles.wrapper}>
      <div style={styles.spinnerWrap}>
        <div className="ruom-loading-spinner" style={styles.spinner} />
        <Package size={32} style={styles.icon} />
      </div>
      <p style={styles.text}>Loading Ruom</p>
      <p style={styles.sub}>Please wait…</p>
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
    animation: 'ruomFadeIn 0.4s ease-out',
  },
  spinnerWrap: {
    position: 'relative',
    width: 64,
    height: 64,
    marginBottom: 24,
  },
  spinner: {
    position: 'absolute',
    inset: 0,
    border: '3px solid var(--dash-border)',
    borderTopColor: 'var(--dash-accent)',
    borderRadius: '50%',
    animation: 'ruomSpin 0.8s linear infinite',
  },
  icon: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    color: 'var(--dash-text-muted)',
    opacity: 0.8,
  },
  text: {
    fontSize: '1.1rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    margin: 0,
    marginBottom: 4,
  },
  sub: {
    fontSize: '0.9rem',
    color: 'var(--dash-text-muted)',
    margin: 0,
  },
}
