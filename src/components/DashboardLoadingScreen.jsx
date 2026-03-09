import { useState } from 'react'
import { useTheme } from '../context/ThemeContext'
import Sidebar from './Sidebar'

export default function DashboardLoadingScreen() {
  const { theme } = useTheme()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  return (
    <div
      className="dashboard-wrapper dashboard-loading-screen"
      data-theme={theme}
      style={styles.wrapper}
    >
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} onOpenChange={setSidebarOpen} />
      <main className="dashboard-main" style={styles.main}>
        <div style={styles.content}>
          <div style={styles.spinnerWrap}>
            <div className="ruom-loading-spinner" style={styles.spinner} />
          </div>
          <p style={styles.text}>Loading your workspace</p>
          <p style={styles.sub}>Just a moment…</p>
        </div>
      </main>
    </div>
  )
}

const styles = {
  wrapper: {
    minHeight: '100vh',
    backgroundColor: 'var(--dash-bg)',
    padding: 24,
    animation: 'ruomFadeIn 0.3s ease-out',
  },
  main: {
    marginLeft: 268,
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
  },
  spinnerWrap: {
    position: 'relative',
    width: 56,
    height: 56,
    marginBottom: 20,
  },
  spinner: {
    position: 'absolute',
    inset: 0,
    border: '3px solid var(--dash-border)',
    borderTopColor: 'var(--dash-accent)',
    borderRadius: '50%',
    animation: 'ruomSpin 0.7s linear infinite',
  },
  text: {
    fontSize: '1.05rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    margin: 0,
    marginBottom: 4,
  },
  sub: {
    fontSize: '0.875rem',
    color: 'var(--dash-text-muted)',
    margin: 0,
  },
}