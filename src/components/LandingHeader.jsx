import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Menu, X } from 'lucide-react'
import { USE_CASES } from '../lib/useCaseData'

const LOGO_DARK = '/ruomlogodarkmode-removebg-preview.png'

export default function LandingHeader() {
  const [logoError, setLogoError] = useState(false)
  const [activePanel, setActivePanel] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const headerRef = useRef(null)
  const touchHandledRef = useRef(false)

  const useCaseList = Object.values(USE_CASES)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!headerRef.current?.contains(e.target)) {
        setActivePanel(null)
        setMobileOpen(false)
      }
    }
    document.addEventListener('click', handleClickOutside)
    document.addEventListener('touchend', handleClickOutside, { passive: true })
    return () => {
      document.removeEventListener('click', handleClickOutside)
      document.removeEventListener('touchend', handleClickOutside)
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActivePanel(null)
        setMobileOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  const toggle = (panel) => {
    setActivePanel((prev) => (prev === panel ? null : panel))
  }

  const closeAll = () => {
    setActivePanel(null)
    setMobileOpen(false)
  }

  return (
    <header className={`landing-header ${activePanel ? 'is-expanded' : ''}`} ref={headerRef}>
      <div className="landing-header-inner">
        <div className="landing-header-left">
          <Link to="/" className="landing-logo-wrap" aria-label="Ruom Home" onClick={closeAll}>
            {logoError ? (
              <span className="landing-logo-text">Ruom</span>
            ) : (
              <img src={LOGO_DARK} alt="Ruom" className="landing-logo landing-logo-inverted" onError={() => setLogoError(true)} />
            )}
          </Link>
        </div>

        <nav className="landing-header-nav" aria-label="Main">
          <Link to="/" className="landing-header-nav-link" onClick={closeAll}>Home</Link>
          <button
            type="button"
            className={`landing-header-nav-trigger ${activePanel === 'use-cases' ? 'is-active' : ''}`}
            onClick={() => toggle('use-cases')}
            aria-expanded={activePanel === 'use-cases'}
          >
            Use Cases
            <ChevronDown size={16} className={`landing-header-chevron ${activePanel === 'use-cases' ? 'is-open' : ''}`} aria-hidden />
          </button>
          <Link to="/pricing" className="landing-header-nav-link" onClick={closeAll}>Pricing</Link>
        </nav>

        <div className="landing-header-right">
          <div className="landing-header-actions">
            <Link to="/auth?signup=1" className="landing-header-btn landing-header-btn-ghost" onClick={closeAll}>Sign up</Link>
            <Link to="/auth" className="landing-header-btn landing-header-btn-primary" onClick={closeAll}>Login</Link>
          </div>
          <button
            type="button"
            className="landing-header-hamburger"
            onClick={(e) => {
              e.stopPropagation()
              if (touchHandledRef.current) {
                touchHandledRef.current = false
                return
              }
              setMobileOpen((v) => !v)
              setActivePanel(null)
            }}
            onTouchEnd={(e) => {
              touchHandledRef.current = true
              setMobileOpen((v) => !v)
              setActivePanel(null)
              e.preventDefault()
              e.stopPropagation()
            }}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Desktop mega panel */}
      <div className={`landing-mega-panel ${activePanel ? 'is-open' : ''}`}>
        <div className="landing-mega-content">
          {activePanel === 'use-cases' && (
            <div className="landing-mega-grid landing-mega-grid--usecases">
              {useCaseList.map((uc) => (
                <Link
                  key={uc.slug}
                  to={`/use-cases/${uc.slug}`}
                  className="landing-mega-uc-link"
                  onClick={closeAll}
                >
                  <span className="landing-mega-uc-title">{uc.title}</span>
                  <span className="landing-mega-uc-desc">{uc.headline}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile menu */}
      <div className={`landing-mobile-menu ${mobileOpen ? 'is-open' : ''}`}>
        <div className="landing-mobile-menu-inner">
          <Link to="/" className="landing-mobile-link" onClick={closeAll}>Home</Link>
          <button
            type="button"
            className="landing-mobile-link landing-mobile-toggle"
            onClick={() => toggle('use-cases')}
          >
            Use Cases
            <ChevronDown size={16} className={`landing-header-chevron ${activePanel === 'use-cases' ? 'is-open' : ''}`} />
          </button>
          <div className={`landing-mobile-sub ${activePanel === 'use-cases' ? 'is-open' : ''}`}>
            <div>
              {useCaseList.map((uc) => (
                <Link
                  key={uc.slug}
                  to={`/use-cases/${uc.slug}`}
                  className="landing-mobile-sub-link"
                  onClick={closeAll}
                >
                  {uc.title}
                </Link>
              ))}
            </div>
          </div>
          <Link to="/pricing" className="landing-mobile-link" onClick={closeAll}>Pricing</Link>
          <div className="landing-mobile-divider" />
          <div className="landing-mobile-actions">
            <Link to="/auth?signup=1" className="landing-mobile-btn landing-mobile-btn-ghost" onClick={closeAll}>Sign up</Link>
            <Link to="/auth" className="landing-mobile-btn landing-mobile-btn-primary" onClick={closeAll}>Login</Link>
          </div>
        </div>
      </div>
    </header>
  )
}
