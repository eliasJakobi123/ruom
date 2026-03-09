import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ToastProvider } from '../context/ToastContext'
import { useTheme } from '../context/ThemeContext'
import Sidebar from './Sidebar'
import MasteryNotificationListener from './MasteryNotificationListener'

function DashboardContent({ children }) {
  const location = useLocation()
  const { theme } = useTheme()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  return (
    <>
      {children}
    <div
      className={`dashboard-wrapper ${location.pathname === '/dashboard/profile' ? 'dashboard-profile-page' : ''}`}
      data-theme={theme}
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--dash-bg)',
        padding: 24,
      }}
    >
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} onOpenChange={setSidebarOpen} />
      <main className="dashboard-main" style={styles.main}>
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
    </div>
    </>
  )
}

export default function DashboardLayout() {
  return (
    <ToastProvider>
      <DashboardContent>
        <MasteryNotificationListener />
      </DashboardContent>
    </ToastProvider>
  )
}

const styles = {
  main: {
    marginLeft: 268,
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
  },
}
