import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, MessageCircle, Star } from 'lucide-react'
import { useTheme, ThemeContext } from '../context/ThemeContext'
import { ToastProvider, useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../lib/hooks'
import RuomLoading from '../components/RuomLoading'
import RuomError from '../components/RuomError'
import SpaceCard from '../components/SpaceCard'
import FileItem from '../components/FileItem'
import VisitorPasswordModal from '../components/VisitorPasswordModal'
import VisitorNameModal from '../components/VisitorNameModal'
import RuomChatSidebar from '../components/RuomChatSidebar'
import FilePreviewModal from '../components/FilePreviewModal'
import { supabase } from '../lib/supabase'
import { trackRuomView, trackRuomViewLeave, trackRuomViewHeartbeat, trackRuomViewSpace, trackRuomViewFile, getRuomRole, getMyInvites, acceptInvite, declineInvite, verifyRuomPassword, RUOM_ROLES, getRuomFileUrl } from '../lib/ruomService'
import { getGradientCss } from '../lib/ruomCoverGradients'

function RuomViewContent() {
  const { theme } = useTheme()
  const { showToast } = useToast()
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const { favoriteIds, toggleFavorite } = useFavorites()
  const commentIdFromUrl = searchParams.get('comment')
  const [chatOpen, setChatOpen] = useState(!!commentIdFromUrl)
  const [ruom, setRuom] = useState(null)
  const [spaces, setSpaces] = useState([])
  const [rootFiles, setRootFiles] = useState([])
  const [creator, setCreator] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedSpaceId, setSelectedSpaceId] = useState(null)
  const [gatesPassed, setGatesPassed] = useState(false)
  const [showVisitorPassword, setShowVisitorPassword] = useState(false)
  const [showVisitorName, setShowVisitorName] = useState(false)
  const [spaceFiles, setSpaceFiles] = useState({})
  const [allFiles, setAllFiles] = useState([])
  const [visitorName, setVisitorName] = useState(null)
  const [currentViewId, setCurrentViewId] = useState(null)
  const [role, setRole] = useState(null) // 'owner' | 'admin' | 'editor' | 'viewer'
  const [pendingInvite, setPendingInvite] = useState(null) // when user has no role but was invited
  const [inviteActionId, setInviteActionId] = useState(null)
  const [showPromoCard, setShowPromoCard] = useState(false)
  const [promoDismissed, setPromoDismissed] = useState(false)
  const [promoClosing, setPromoClosing] = useState(false)
  const [previewFile, setPreviewFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const viewTrackedForRuomRef = useRef(null) // avoid duplicate view insert (e.g. Strict Mode re-run)
  const activeSecondsRef = useRef(0) // for leave-on-unmount

  useEffect(() => {
    if (promoDismissed) return
    const t = setTimeout(() => setShowPromoCard(true), 45000)
    return () => clearTimeout(t)
  }, [promoDismissed])

  useEffect(() => {
    if (!slug) return
    async function load() {
      setLoading(true)
      setError(null)
      const { data: ruomData, error: ruomErr } = await supabase
        .from('ruoms')
        .select('id, slug, owner_id, title, message, user_logo_url, cover_gradient, ask_for_name, download_content_allowed, created_at, updated_at, has_password')
        .eq('slug', slug)
        .single()
      if (ruomErr || !ruomData) {
        setError(ruomErr?.message || 'Ruom not found')
        setLoading(false)
        return
      }
      setRuom(ruomData)

      const { data: creatorData } = await supabase
        .from('profiles')
        .select('full_name, username, avatar_url')
        .eq('id', ruomData.owner_id)
        .single()
      setCreator(creatorData)

      const { data: spacesData } = await supabase
        .from('ruom_spaces')
        .select('*')
        .eq('ruom_id', ruomData.id)
        .order('sort_order')
      setSpaces(spacesData || [])

      const { data: allFilesData } = await supabase
        .from('ruom_files')
        .select('*')
        .eq('ruom_id', ruomData.id)
        .order('sort_order')
      const all = allFilesData || []
      setAllFiles(all)
      setRootFiles(all.filter((f) => !f.space_id))

      if (ruomData.has_password) {
        setShowVisitorPassword(true)
      } else if (ruomData.ask_for_name) {
        setShowVisitorName(true)
      } else {
        setGatesPassed(true)
      }
      setLoading(false)
    }
    load()
  }, [slug])

  const refreshRole = useCallback(() => {
    if (!ruom?.id || !user?.id) {
      setRole(null)
      return
    }
    getRuomRole(ruom.id, user.id).then(setRole)
  }, [ruom?.id, user?.id])

  useEffect(() => {
    refreshRole()
  }, [refreshRole])

  // When user has no role but is logged in, check for pending invite (e.g. opened from invitation notification)
  useEffect(() => {
    if (!user?.id || !ruom?.id || role !== null) {
      setPendingInvite(null)
      return
    }
    getMyInvites(user.id).then((invites) => {
      const forThisRuom = (invites || []).find((i) => i.ruom_id === ruom.id)
      setPendingInvite(forThisRuom || null)
    })
  }, [user?.id, ruom?.id, role])

  // Refetch role when window gains focus (e.g. accepted invite in another tab)
  useEffect(() => {
    const onFocus = () => refreshRole()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refreshRole])

  // Background preload: start loading file URLs when Ruom is open (idle callback to avoid blocking)
  useEffect(() => {
    if (!gatesPassed || !allFiles?.length) return
    const schedule = window.requestIdleCallback || ((cb) => setTimeout(cb, 500))
    schedule(() => {
      allFiles.forEach((file) => {
        const url = getRuomFileUrl(file.storage_path)
        if (!url) return
        const type = (file.file_type || '').toLowerCase()
        const name = file.file_name || ''
        if (type.startsWith('image/') || /\.(jpe?g|png|gif|webp)(\?|$)/i.test(name)) {
          const img = new Image()
          img.src = url
        } else if (type.includes('pdf') || name.toLowerCase().endsWith('.pdf')) {
          fetch(url, { method: 'HEAD' }).catch(() => {})
        }
      })
    })
  }, [gatesPassed, allFiles])

  // One view per visit: only insert once per ruom (avoids duplicate views from effect re-runs / Strict Mode)
  useEffect(() => {
    if (!gatesPassed || !ruom) return
    if (viewTrackedForRuomRef.current === ruom.id) return
    viewTrackedForRuomRef.current = ruom.id
    let mounted = true
    const nameToStore = visitorName || null
    trackRuomView(ruom.id, user?.id || null, null, null, nameToStore)
      .then(({ view }) => { if (mounted && view?.id) setCurrentViewId(view.id) })
      .catch(() => {})
    return () => { mounted = false }
  }, [gatesPassed, ruom?.id, user?.id, visitorName])

  // Active-time tracking: only count seconds when tab is visible and user had recent interaction
  useEffect(() => {
    if (!currentViewId) return
    activeSecondsRef.current = 0
    let activeSeconds = 0
    let lastActivityAt = Date.now()
    const ACTIVITY_IDLE_MS = 20000   // consider "active" if interaction in last 20s
    const HEARTBEAT_INTERVAL_MS = 15000  // push every 15s when active

    const markActive = () => { lastActivityAt = Date.now() }
    const throttledMarkActive = (() => {
      let t = 0
      return () => {
        const now = Date.now()
        if (now - t < 2000) return
        t = now
        markActive()
      }
    })()

    const flushLeave = (finalActive = null) => {
      const toSend = finalActive != null ? finalActive : activeSeconds
      activeSecondsRef.current = Math.max(0, Math.floor(toSend))
      trackRuomViewLeave(currentViewId, toSend)
    }

    const heartbeat = () => {
      if (document.visibilityState !== 'visible') return
      const idle = Date.now() - lastActivityAt
      if (idle < ACTIVITY_IDLE_MS) {
        activeSeconds += HEARTBEAT_INTERVAL_MS / 1000
        activeSecondsRef.current = activeSeconds
        trackRuomViewHeartbeat(currentViewId, activeSeconds)
      }
    }

    const computeFinalActive = () => {
      if (document.visibilityState === 'visible') {
        const idle = Date.now() - lastActivityAt
        if (idle < ACTIVITY_IDLE_MS) return activeSeconds + Math.min(idle / 1000, HEARTBEAT_INTERVAL_MS / 1000)
      }
      return activeSeconds
    }

    const handleLeave = () => {
      if (document.visibilityState === 'hidden') {
        const idle = Date.now() - lastActivityAt
        if (idle < ACTIVITY_IDLE_MS) activeSeconds += Math.min(idle / 1000, HEARTBEAT_INTERVAL_MS / 1000)
      }
      flushLeave()
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') handleLeave()
    }

    const handleBeforeUnload = () => { flushLeave(computeFinalActive()) }
    window.addEventListener('beforeunload', handleBeforeUnload)
    document.addEventListener('visibilitychange', handleVisibility)

    const activityEvents = ['mousemove', 'mousedown', 'scroll', 'keydown', 'click', 'touchstart']
    activityEvents.forEach((ev) => document.addEventListener(ev, throttledMarkActive))

    const intervalId = setInterval(heartbeat, HEARTBEAT_INTERVAL_MS)

    return () => {
      clearInterval(intervalId)
      activityEvents.forEach((ev) => document.removeEventListener(ev, throttledMarkActive))
      window.removeEventListener('beforeunload', handleBeforeUnload)
      document.removeEventListener('visibilitychange', handleVisibility)
      // Leave when navigating away (SPA) so left_at is set and we don't have "open" views forever
      trackRuomViewLeave(currentViewId, activeSecondsRef.current)
    }
  }, [currentViewId])

  // Track opened spaces/files for analytics
  useEffect(() => {
    if (!currentViewId) return
    if (selectedSpaceId) trackRuomViewSpace(currentViewId, selectedSpaceId)
  }, [currentViewId, selectedSpaceId])

  useEffect(() => {
    if (!currentViewId || !previewFile?.id) return
    trackRuomViewFile(currentViewId, previewFile.id)
  }, [currentViewId, previewFile?.id])

  const selectedSpace = spaces.find((s) => s.id === selectedSpaceId)

  useEffect(() => {
    if (!selectedSpaceId) return
    const files = allFiles.filter((f) => f.space_id === selectedSpaceId)
    setSpaceFiles((prev) => ({ ...prev, [selectedSpaceId]: files }))
  }, [selectedSpaceId, allFiles])

  const filesInView = selectedSpace ? (spaceFiles[selectedSpace.id] || []) : rootFiles

  const handlePasswordSuccess = () => {
    setShowVisitorPassword(false)
    if (ruom?.ask_for_name) setShowVisitorName(true)
    else {
      setGatesPassed(true)
      showToast('Welcome!', 'success')
    }
  }

  const handleNameSubmit = (name) => {
    const finalName = (name && name.trim()) || 'Guest'
    setVisitorName(finalName)
    setShowVisitorName(false)
    setGatesPassed(true)
    showToast('Welcome!', 'success')
  }

  const handleAcceptInvite = async () => {
    if (!pendingInvite || !user?.id) return
    setInviteActionId(pendingInvite.id)
    const { member, error } = await acceptInvite(pendingInvite.id, user.id)
    setInviteActionId(null)
    if (error) {
      showToast(error, 'error')
      return
    }
    setPendingInvite(null)
    showToast(`You joined as ${RUOM_ROLES[pendingInvite.role]?.label || pendingInvite.role}`, 'success')
    refreshRole()
  }

  const handleDeclineInvite = async () => {
    if (!pendingInvite || !user?.id) return
    setInviteActionId(pendingInvite.id)
    const { error } = await declineInvite(pendingInvite.id, user.id)
    setInviteActionId(null)
    if (error) {
      showToast(error, 'error')
      return
    }
    setPendingInvite(null)
    showToast('Invitation declined', 'success')
  }

  if (loading) {
    return <RuomLoading />
  }

  if (error || !ruom) {
    return <RuomError linkTo="/" linkLabel="Back to home" />
  }

  if (!gatesPassed) {
    return (
      <>
        <VisitorPasswordModal
          isOpen={showVisitorPassword}
          onClose={() => window.history.back()}
          onVerify={(input) => verifyRuomPassword(slug, input)}
          onSuccess={handlePasswordSuccess}
        />
        <VisitorNameModal
          isOpen={showVisitorName}
          onClose={() => window.history.back()}
          onSubmit={(name) => handleNameSubmit(name)}
        />
      </>
    )
  }

  const creatorName = creator?.full_name || (creator?.username ? `@${creator.username}` : 'Unknown')
  const isFav = user && favoriteIds.has(ruom.id)
  const roleLabels = { owner: 'Creator', admin: 'Admin', editor: 'Editor', viewer: 'Viewer' }
  const roleLabel = role ? roleLabels[role] || 'Viewer' : 'Viewer'
  const canEdit = user && ['owner', 'admin', 'editor'].includes(role || '')
  const userDisplayName = profile?.full_name?.trim() || (profile?.username ? `@${profile.username}` : '')
  const userAvatarLetters = (userDisplayName || profile?.username || '?').replace(/^@/, '').slice(0, 2).toUpperCase()

  return (
    <div className="dashboard-wrapper new-ruom-page ruom-preview-page" data-theme={theme} style={styles.wrapper}>
      <header
        className="ruom-topbar"
        style={{
          ...styles.topBar,
          ...(chatOpen ? { paddingRight: 360 + 24 } : {}),
        }}
      >
        <div style={styles.topBarActions}>
          {user && (
            <>
              {role != null && (
                <span
                  style={{
                    ...styles.roleBadge,
                    backgroundColor: canEdit ? 'var(--dash-accent)' : 'var(--dash-border)',
                    color: canEdit ? '#fff' : 'var(--dash-text-muted)',
                  }}
                >
                  {roleLabel}
                </span>
              )}
              {canEdit && (
                <Link to={`/dashboard/ruoms/edit/${slug}`} style={styles.topBarBtn} title="Edit Ruom">
                  Edit
                </Link>
              )}
              <button
                type="button"
                style={styles.topBarBtn}
                onClick={async () => {
                  const added = await toggleFavorite(ruom.id)
                  showToast(added ? 'Added to favorites' : 'Removed from favorites')
                }}
                title={isFav ? 'Remove from favorites' : 'Add to favorites'}
              >
                <Star size={20} fill={isFav ? 'currentColor' : 'none'} />
                {isFav ? 'Saved' : 'Add to favorites'}
              </button>
              <Link to="/dashboard/profile" style={styles.profileLink} title="Profile">
                <span style={styles.profileAvatar}>{userAvatarLetters}</span>
                <span style={styles.profileName}>{userDisplayName || 'Profile'}</span>
              </Link>
            </>
          )}
        </div>
      </header>

      {!chatOpen && (
        <button
          type="button"
          className="ruom-chat-fab"
          style={{
            ...styles.chatFab,
            ...(showPromoCard && !promoDismissed && !promoClosing && role !== 'owner' ? styles.chatFabOverPromo : {}),
          }}
          onClick={() => setChatOpen(true)}
          title="Open chat"
          aria-label="Open chat"
        >
          <MessageCircle size={22} />
          <span>Chat</span>
        </button>
      )}

      {user && pendingInvite && (
        <div style={styles.inviteBanner}>
          <span style={styles.inviteBannerText}>
            You're invited as {RUOM_ROLES[pendingInvite.role]?.label || pendingInvite.role}
          </span>
          <div style={styles.inviteBannerActions}>
            <button
              type="button"
              className="dashboard-btn-primary"
              style={styles.inviteBannerAccept}
              disabled={!!inviteActionId}
              onClick={handleAcceptInvite}
            >
              {inviteActionId ? '…' : 'Accept'}
            </button>
            <button
              type="button"
              style={styles.inviteBannerDecline}
              disabled={!!inviteActionId}
              onClick={handleDeclineInvite}
            >
              Decline
            </button>
          </div>
        </div>
      )}

      <div
          className={`ruom-view-layout ${chatOpen ? 'ruom-view-layout--chat-open' : ''}`}
          style={{
            ...styles.viewLayout,
            ...(chatOpen ? { paddingRight: 360 + 24 } : {}),
          }}
        >
        <main className="ruom-view-main" style={styles.viewMain}>
          <div className="page-enter" style={styles.page}>
        {ruom.cover_gradient && !selectedSpace && (
          <div style={styles.coverSection}>
            <div
              className="page-enter"
              style={{
                ...styles.coverBar,
                background: getGradientCss(ruom.cover_gradient),
              }}
              aria-hidden
            />
          </div>
        )}
        {!selectedSpace ? (
          <>
            <div style={styles.hero}>
              {ruom.user_logo_url && <img src={ruom.user_logo_url} alt="" className="new-ruom-user-logo" style={styles.userLogo} />}
              <h1 className="new-ruom-hero-title" style={styles.title}>{ruom.title || 'Ruom'}</h1>
              {ruom.message && <p className="new-ruom-hero-message" style={styles.message}>{ruom.message}</p>}
              <div style={styles.creatorRow}>
                {role === 'owner' ? (
                  <>
                    <span style={styles.creator}>Your Ruom</span>
                    {creator?.avatar_url ? (
                      <img src={creator.avatar_url} alt="" style={styles.creatorAvatar} />
                    ) : (
                      <span style={styles.creatorAvatarPlaceholder}>{creatorName.charAt(0).toUpperCase()}</span>
                    )}
                    <span style={styles.creatorName}>{creatorName}</span>
                  </>
                ) : (
                  <>
                    <span style={styles.creator}>Created by</span>
                    {creator?.avatar_url ? (
                      <img src={creator.avatar_url} alt="" style={styles.creatorAvatar} />
                    ) : (
                      <span style={styles.creatorAvatarPlaceholder}>{creatorName.charAt(0).toUpperCase()}</span>
                    )}
                    <span style={styles.creatorName}>{creatorName}</span>
                  </>
                )}
              </div>
            </div>

            {(spaces.length > 0 || rootFiles.length > 0) && (
              <div className="ruom-overview-enter ruom-overview-drop-zone" style={styles.overviewContainer}>
                <div className="dashboard-card-row new-ruom-cards" style={styles.cardRow}>
                  {spaces.map((space) => (
                    <div key={space.id} className="new-ruom-space-card-wrap">
                      <SpaceCard
                        title={space.name}
                        fileCount={allFiles.filter((f) => f.space_id === space.id).length}
                        borderColor={space.border_color || '#000000'}
                        isSelected={selectedSpaceId === space.id}
                        onClick={() => setSelectedSpaceId(space.id)}
                      />
                    </div>
                  ))}
                  {rootFiles.map((file) => (
                    <FileItem
                      key={file.id}
                      file={{ name: file.file_name, file_name: file.file_name, type: file.file_type, storage_path: file.storage_path, url: getRuomFileUrl(file.storage_path) }}
                      inSpace
                      fillCell={spaces.length > 0 || rootFiles.length > 1}
                      singleItem={spaces.length === 0 && rootFiles.length === 1}
                      onClick={(f) => { setPreviewFile(file); setPreviewUrl(getRuomFileUrl(file.storage_path)) }}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div
            className="space-view-enter"
            style={{ ...styles.spaceView, borderColor: selectedSpace.border_color || '#000000' }}
          >
            <button type="button" style={styles.spaceBack} onClick={() => setSelectedSpaceId(null)}>
              <ArrowLeft size={18} />
              {selectedSpace.name}
            </button>
            <div style={styles.filesGrid}>
              {(filesInView || []).map((file) => (
                <FileItem
                  key={file.id}
                  file={{ name: file.file_name, file_name: file.file_name, type: file.file_type, storage_path: file.storage_path, url: getRuomFileUrl(file.storage_path) }}
                  onClick={(f) => { setPreviewFile(file); setPreviewUrl(getRuomFileUrl(file.storage_path)) }}
                  inSpace
                />
              ))}
            </div>
          </div>
        )}
            <footer className="ruom-powered-by" style={{ ...styles.poweredBy, backgroundColor: theme === 'light' ? '#e8e8e8' : '#2a2a2a' }}>
              <span style={styles.poweredByText}>Powered by</span>
              <Link to="/" style={styles.poweredByLink} aria-label="Ruom">
                <img
                  src="/ruomlogodarkmode-removebg-preview.png"
                  alt="Ruom"
                  style={{
                    ...styles.poweredByLogo,
                    ...(theme === 'light' ? { filter: 'invert(1)' } : {}),
                  }}
                />
              </Link>
            </footer>
          </div>
        </main>
        <FilePreviewModal
          isOpen={!!previewFile}
          file={previewFile}
          url={previewUrl}
          onClose={() => { setPreviewFile(null); setPreviewUrl(null) }}
          downloadAllowed={ruom?.download_content_allowed !== false}
        />
        <RuomChatSidebar
          isOpen={chatOpen}
          onClose={() => setChatOpen(false)}
          ruomId={ruom.id}
          ownerId={ruom.owner_id}
          allFiles={allFiles}
          slug={slug}
          highlightCommentId={commentIdFromUrl}
        />
      </div>

      {showPromoCard && !promoDismissed && role !== 'owner' && (
        <div
          className={`ruom-promo-card ${promoClosing ? 'ruom-promo-card--closing' : ''}`}
          style={styles.promoCard}
        >
          <div style={styles.promoInner}>
            <img src={theme === 'light' ? '/ruomlogowhitemode.png' : '/ruomlogodarkmode-removebg-preview.png'} alt="Ruom" style={styles.promoLogo} />
            <p style={styles.promoTitle}>Like what you see?</p>
            <p style={styles.promoText}>Create your own Ruom – free, in 60 seconds.</p>
            <div style={styles.promoActions}>
              <Link
                to="/"
                className="dashboard-btn-primary"
                style={styles.promoBtn}
              >
                Create your Ruom →
              </Link>
              <button
                type="button"
                style={styles.promoClose}
                onClick={() => {
                  setPromoClosing(true)
                  setTimeout(() => {
                    setPromoDismissed(true)
                    setPromoClosing(false)
                  }, 300)
                }}
                aria-label="Close"
              >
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
    display: 'flex',
    flexDirection: 'column',
  },
  viewLayout: {
    display: 'flex',
    flexDirection: 'row',
    flex: 1,
    minHeight: 'calc(100vh - 96px)',
    gap: 0,
  },
  viewMain: {
    flex: 1,
    minWidth: 0,
    overflow: 'auto',
  },
  page: { maxWidth: 1100, margin: '0 auto', paddingLeft: 16, paddingRight: 16, paddingBottom: 48 },
  coverSection: {
    marginBottom: '2rem',
  },
  coverBar: {
    width: '100%',
    height: 200,
    borderRadius: 16,
    flexShrink: 0,
  },
  hero: { marginBottom: '2rem' },
  userLogo: { width: 150, height: 50, borderRadius: 12, objectFit: 'cover', marginBottom: '1rem' },
  title: { fontSize: '2.25rem', fontWeight: 700, color: 'var(--dash-text)', marginBottom: '0.75rem' },
  message: { fontSize: '1.2rem', color: 'var(--dash-text-muted)', marginBottom: '1.25rem', whiteSpace: 'pre-wrap' },
  creatorRow: { display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' },
  creatorAvatar: { width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' },
  creatorAvatarPlaceholder: {
    width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'var(--dash-accent)', color: '#fff', fontSize: '0.85rem', fontWeight: 600,
  },
  creatorName: { fontSize: '0.9rem', fontWeight: 500, color: 'var(--dash-text)' },
  creator: { fontSize: '0.85rem', color: 'var(--dash-text-muted)', opacity: 0.9 },
  overviewContainer: { borderRadius: 16, padding: '1rem' },
  cardRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gridAutoRows: 220,
    gap: '1rem',
    marginBottom: '1.5rem',
    alignItems: 'stretch',
  },
  spaceView: { marginTop: '1rem', padding: '1.5rem', border: '1px solid', borderRadius: 20, backgroundColor: 'var(--dash-card)' },
  spaceBack: { display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0', marginBottom: '1rem', backgroundColor: 'transparent', border: 'none', color: 'var(--dash-text)', fontSize: '0.95rem', cursor: 'pointer' },
  filesGrid: { display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'stretch', minHeight: 220 },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: '100%',
    paddingTop: 16,
    paddingBottom: 16,
  },
  roleBadge: {
    fontSize: '0.8rem',
    fontWeight: 600,
    padding: '0.35rem 0.75rem',
    borderRadius: 8,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  topBarActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    pointerEvents: 'auto',
    marginLeft: 'auto',
  },
  inviteBanner: {
    position: 'fixed',
    top: 80,
    left: 24,
    right: 24,
    zIndex: 49,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '1rem',
    padding: '0.75rem 1.25rem',
    backgroundColor: 'rgba(58, 134, 255, 0.12)',
    border: '1px solid rgba(58, 134, 255, 0.3)',
    borderRadius: 12,
    pointerEvents: 'auto',
  },
  inviteBannerText: { fontSize: '0.95rem', fontWeight: 500, color: 'var(--dash-text)' },
  inviteBannerActions: { display: 'flex', gap: '0.5rem' },
  inviteBannerAccept: {
    padding: '0.4rem 1rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
  inviteBannerDecline: {
    padding: '0.4rem 1rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    backgroundColor: 'transparent',
    color: 'var(--dash-text-muted)',
    border: '1px solid var(--dash-border)',
    borderRadius: 8,
    cursor: 'pointer',
  },
  topBarBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 1rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--dash-text)',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    cursor: 'pointer',
    textDecoration: 'none',
  },
  profileLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.4rem 0.75rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    textDecoration: 'none',
    color: 'var(--dash-text)',
    fontSize: '0.9rem',
    fontWeight: 500,
  },
  profileAvatar: {
    width: 28,
    height: 28,
    borderRadius: '50%',
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    fontSize: '0.75rem',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    maxWidth: 120,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  chatFab: {
    position: 'fixed',
    bottom: 24,
    right: 24,
    zIndex: 1001,
    height: 48,
    paddingLeft: 20,
    paddingRight: 20,
    borderRadius: 12,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    border: 'none',
    boxShadow: '0 4px 12px rgba(58, 134, 255, 0.25), 0 2px 6px rgba(0,0,0,0.08)',
    cursor: 'pointer',
    fontSize: '0.9rem',
    fontWeight: 600,
    letterSpacing: '-0.01em',
    transition: 'bottom 0.35s cubic-bezier(0.34, 1.2, 0.64, 1), transform 0.2s ease, box-shadow 0.2s ease',
  },
  chatFabOverPromo: {
    bottom: 280,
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
  poweredBy: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    marginTop: '2rem',
    padding: '0.6rem 1rem',
    borderRadius: 12,
    alignSelf: 'center',
  },
  poweredByText: {
    fontSize: '0.85rem',
    color: 'var(--dash-text-muted)',
  },
  poweredByLink: {
    display: 'inline-flex',
    alignItems: 'center',
    textDecoration: 'none',
    opacity: 0.9,
    transition: 'opacity 0.2s ease',
  },
  poweredByLogo: {
    height: 32,
    width: 'auto',
    objectFit: 'contain',
  },
}

function RuomViewThemeOverride({ children }) {
  const { user } = useAuth()
  const parentTheme = useTheme()
  const effectiveTheme = user ? parentTheme.theme : 'light'
  return (
    <ThemeContext.Provider value={{ theme: effectiveTheme, setTheme: () => {} }}>
      {children}
    </ThemeContext.Provider>
  )
}

export default function RuomView() {
  return (
    <RuomViewThemeOverride>
      <ToastProvider>
        <RuomViewContent />
      </ToastProvider>
    </RuomViewThemeOverride>
  )
}
