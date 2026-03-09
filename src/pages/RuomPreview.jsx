import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ThemeProvider, useTheme } from '../context/ThemeContext'
import { ToastProvider, useToast } from '../context/ToastContext'
import SpaceCard from '../components/SpaceCard'
import FileItem from '../components/FileItem'
import VisitorPasswordModal from '../components/VisitorPasswordModal'
import VisitorNameModal from '../components/VisitorNameModal'
import { verifyPreviewPassword, clearPreviewPassword } from '../lib/previewPassword'
import { getGradientCss } from '../lib/ruomCoverGradients'
import { getRuomFileUrl } from '../lib/ruomService'

function RuomPreviewContent() {
  const { theme } = useTheme()
  const { showToast } = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state || {}
  const { title = '', message = '', spaces = [], rootFiles = [], userLogo = null, coverGradient = null, previewPasswordKey = null, askForName = false, savedSlug = null, savedRuomId = null } = state
  const hasState = Object.keys(state).length > 0
  const [selectedSpaceId, setSelectedSpaceId] = useState(null)
  const [showPromoCard, setShowPromoCard] = useState(false)
  const [promoDismissed, setPromoDismissed] = useState(false)
  const [gatesPassed, setGatesPassed] = useState(false)
  const [showVisitorPassword, setShowVisitorPassword] = useState(false)
  const [showVisitorName, setShowVisitorName] = useState(false)

  useEffect(() => {
    if (promoDismissed) return
    const t = setTimeout(() => setShowPromoCard(true), 45000)
    return () => clearTimeout(t)
  }, [promoDismissed])

  useEffect(() => {
    if (!hasState) return
    if (previewPasswordKey) {
      setShowVisitorPassword(true)
    } else if (askForName) {
      setShowVisitorName(true)
    } else {
      setGatesPassed(true)
    }
  }, [hasState, previewPasswordKey, askForName])

  const selectedSpace = spaces.find((s) => s.id === selectedSpaceId)
  const filesInView = selectedSpace ? selectedSpace.files : rootFiles
  const hasContent = spaces.length > 0 || rootFiles.length > 0

  if (!hasState) {
    navigate('/dashboard/ruoms/new', { replace: true })
    return null
  }

  const handlePasswordSuccess = () => {
    if (previewPasswordKey) clearPreviewPassword(previewPasswordKey)
    setShowVisitorPassword(false)
    if (askForName) setShowVisitorName(true)
    else {
      setGatesPassed(true)
      showToast('Welcome!', 'success')
    }
  }

  const handleNameSubmit = (name) => {
    setShowVisitorName(false)
    setGatesPassed(true)
    showToast(`Welcome, ${name}!`, 'success')
  }

  if (!gatesPassed) {
    return (
      <>
        <VisitorPasswordModal
          isOpen={showVisitorPassword}
          onClose={() => navigate('/dashboard/ruoms/new', { replace: true })}
          onVerify={(input) => verifyPreviewPassword(previewPasswordKey, input)}
          onSuccess={handlePasswordSuccess}
        />
        <VisitorNameModal
          isOpen={showVisitorName}
          onClose={() => navigate('/dashboard/ruoms/new', { replace: true })}
          onSubmit={handleNameSubmit}
        />
      </>
    )
  }

  return (
    <div className="dashboard-wrapper new-ruom-page ruom-preview-page" data-theme={theme} style={styles.wrapper}>
      <div className="page-enter" style={styles.page}>
        <Link
          to={savedSlug ? `/dashboard/ruoms/edit/${savedSlug}` : '/dashboard/ruoms/new'}
          state={state}
          className="ruom-preview-back-btn"
          style={styles.backToEdit}
        >
          <ArrowLeft size={18} />
          Back to edit
        </Link>

        {coverGradient && (
          <div
            style={{
              ...styles.cover,
              background: getGradientCss(coverGradient),
            }}
            aria-hidden
          />
        )}

        {!selectedSpace ? (
          <>
            <div style={styles.hero}>
              {userLogo && <img src={userLogo} alt="" className="new-ruom-user-logo" style={styles.userLogo} />}
              <h1 className="new-ruom-hero-title" style={styles.title}>{title || 'Ruom'}</h1>
              {message && <p className="new-ruom-hero-message" style={styles.message}>{message}</p>}
              <div style={styles.creatorRow}>
              <span style={styles.creator}>Created by</span>
              {userLogo ? (
                <img src={userLogo} alt="" style={styles.creatorAvatar} />
              ) : (
                <span style={styles.creatorAvatarPlaceholder}>M</span>
              )}
              <span style={styles.creatorName}>Max Mustermann</span>
            </div>
            </div>

            {hasContent && (
              <div className="ruom-overview-enter ruom-overview-drop-zone" style={styles.overviewContainer}>
                <div className="dashboard-card-row new-ruom-cards" style={styles.cardRow}>
                  {spaces.map((space) => (
                    <div key={space.id} className="new-ruom-space-card-wrap">
                      <SpaceCard
                        title={space.name}
                        fileCount={space.files?.length || 0}
                        borderColor={space.borderColor || '#000000'}
                        isSelected={selectedSpaceId === space.id}
                        onClick={() => setSelectedSpaceId(space.id)}
                      />
                    </div>
                  ))}
                  {rootFiles.map((file, i) => (
                    <FileItem
                      key={file.name + i}
                      file={{ ...file, url: file.storage_path ? getRuomFileUrl(file.storage_path) : file.url || file.preview }}
                      inSpace
                      fillCell={spaces.length > 0 || rootFiles.length > 1}
                      singleItem={spaces.length === 0 && rootFiles.length === 1}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div
            className="space-view-enter"
            style={{ ...styles.spaceView, borderColor: selectedSpace.borderColor || '#000000' }}
          >
            <button type="button" style={styles.spaceBack} onClick={() => setSelectedSpaceId(null)}>
              <ArrowLeft size={18} />
              {selectedSpace.name}
            </button>
            <div style={styles.filesGrid}>
              {(filesInView || []).map((file, i) => (
                <FileItem
                  key={file.name + i}
                  file={{ ...file, url: file.storage_path ? getRuomFileUrl(file.storage_path) : file.url || file.preview }}
                  inSpace
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {showPromoCard && !promoDismissed && (
        <div className="ruom-promo-card" style={styles.promoCard}>
          <div style={styles.promoInner}>
            <img src={theme === 'light' ? '/ruomlogowhitemode.png' : '/ruomlogodarkmode-removebg-preview.png'} alt="Ruom" style={styles.promoLogo} />
            <p style={styles.promoTitle}>Like what you see?</p>
            <p style={styles.promoText}>Create your own Ruom – free, in 60 seconds.</p>
            <div style={styles.promoActions}>
              <Link to="/dashboard/ruoms/new" className="dashboard-btn-primary" style={styles.promoBtn}>
                Create your Ruom →
              </Link>
              <button type="button" style={styles.promoClose} onClick={() => setPromoDismissed(true)} aria-label="Close">
                ✕
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const styles = {
  wrapper: {
    minHeight: '100vh',
    backgroundColor: 'var(--dash-bg)',
    padding: 24,
  },
  page: {
    maxWidth: 1100,
    margin: '0 auto',
    paddingLeft: 16,
    paddingRight: 16,
    paddingBottom: 48,
  },
  hero: {
    marginBottom: '2rem',
  },
  userLogo: {
    width: 150,
    height: 50,
    borderRadius: 12,
    objectFit: 'cover',
    marginBottom: '1rem',
  },
  cover: {
    width: '100%',
    height: 200,
    borderRadius: 16,
    marginBottom: '1.25rem',
    flexShrink: 0,
  },
  title: {
    fontSize: '2.25rem',
    fontWeight: 700,
    color: 'var(--dash-text)',
    marginBottom: '0.75rem',
  },
  message: {
    fontSize: '1.2rem',
    color: 'var(--dash-text-muted)',
    lineHeight: 1.5,
    marginBottom: '1.25rem',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  creatorRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginTop: '0.25rem',
  },
  creatorAvatar: {
    width: 28,
    height: 28,
    borderRadius: '50%',
    objectFit: 'cover',
  },
  creatorAvatarPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    fontSize: '0.85rem',
    fontWeight: 600,
  },
  creatorName: {
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--dash-text)',
  },
  creator: {
    fontSize: '0.85rem',
    color: 'var(--dash-text-muted)',
    opacity: 0.9,
  },
  overviewContainer: {
    borderRadius: 16,
    padding: '1rem',
  },
  cardRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gridAutoRows: 220,
    gap: '1rem',
    marginBottom: '1.5rem',
    alignItems: 'stretch',
  },
  spaceView: {
    marginTop: '1rem',
    padding: '1.5rem',
    border: '1px solid',
    borderRadius: 20,
    backgroundColor: 'var(--dash-card)',
  },
  spaceBack: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0',
    marginBottom: '1rem',
    backgroundColor: 'transparent',
    border: 'none',
    color: 'var(--dash-text)',
    fontSize: '0.95rem',
    cursor: 'pointer',
  },
  filesGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '1rem',
    alignItems: 'stretch',
    minHeight: 220,
  },
  backToEdit: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '1.5rem',
    padding: '0.6rem 1rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--dash-text)',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    textDecoration: 'none',
    transition: 'border-color 0.2s, background-color 0.2s',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  },
  promoCard: {
    position: 'fixed',
    bottom: 24,
    right: 24,
    zIndex: 1000,
    minWidth: 280,
    maxWidth: 320,
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 12,
    boxShadow: '0 12px 40px rgba(0,0,0,0.15), 0 0 0 1px var(--dash-border)',
    overflow: 'hidden',
    animation: 'promoCardIn 0.3s ease-out',
  },
  promoInner: { padding: '1rem 1.25rem' },
  promoLogo: {
    display: 'block',
    height: 32,
    width: 'auto',
    marginLeft: 'auto',
    marginRight: 'auto',
    marginBottom: '0.75rem',
    objectFit: 'contain',
  },
  promoTitle: { margin: '0 0 0.25rem 0', fontSize: '1rem', fontWeight: 600, color: 'var(--dash-text)' },
  promoText: { margin: '0 0 1rem 0', fontSize: '0.9rem', color: 'var(--dash-text-muted)', lineHeight: 1.4 },
  promoActions: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' },
  promoBtn: {
    padding: '0.5rem 0.75rem',
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#fff',
    backgroundColor: 'var(--dash-accent)',
    borderRadius: 8,
    textDecoration: 'none',
  },
  promoClose: {
    padding: '0.25rem',
    border: 'none',
    background: 'none',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
    fontSize: '1.1rem',
    lineHeight: 1,
  },
}

export default function RuomPreview() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <RuomPreviewContent />
      </ToastProvider>
    </ThemeProvider>
  )
}
