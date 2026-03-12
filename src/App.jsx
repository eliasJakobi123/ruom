import { Routes, Route, Navigate } from 'react-router-dom'
import { SpeedInsights } from '@vercel/speed-insights/react'
import Landing from './pages/Landing'
import About from './pages/About'
import UseCasePage from './pages/UseCasePage'
import Auth from './pages/Auth'
import DashboardLayout from './components/DashboardLayout'
import DashboardHome from './pages/DashboardHome'
import DashboardInbox from './pages/DashboardInbox'
import DashboardFavorites from './pages/DashboardFavorites'
import DashboardMyRuoms from './pages/DashboardMyRuoms'
import NewRuom from './pages/NewRuom'
import RuomPreview from './pages/RuomPreview'
import RuomView from './pages/RuomView'
import DashboardAnalytics from './pages/DashboardAnalytics'
import DashboardMastery from './pages/DashboardMastery'
import DashboardProfile from './pages/DashboardProfile'
import ProtectedRoute from './components/ProtectedRoute'
import ToolPage from './pages/ToolPage'
import Pricing from './pages/Pricing'

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/about" element={<About />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/use-cases/:slug" element={<UseCasePage />} />
        <Route path="/tools/:toolSlug" element={<ToolPage />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/r/:slug" element={<RuomView />} />
        <Route path="/dashboard/ruoms/new" element={<ProtectedRoute><NewRuom /></ProtectedRoute>} />
        <Route path="/dashboard/ruoms/edit/:slug" element={<ProtectedRoute><NewRuom editMode /></ProtectedRoute>} />
        <Route path="/dashboard/ruoms/new/preview" element={<ProtectedRoute><RuomPreview /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute useDashboardShell><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<DashboardHome />} />
          <Route path="inbox" element={<DashboardInbox />} />
          <Route path="ruoms" element={<DashboardMyRuoms />} />
          <Route path="favorites" element={<DashboardFavorites />} />
          <Route path="analytics" element={<DashboardAnalytics />} />
          <Route path="mastery" element={<DashboardMastery />} />
          <Route path="profile" element={<DashboardProfile />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <SpeedInsights />
    </>
  )
}

export default App
