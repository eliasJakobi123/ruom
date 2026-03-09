import { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  UserPlus,
  ChevronRight,
  Clock,
  FileText,
  MessageCircle,
  Share2,
  CheckCircle2,
  Check,
  X,
  LayoutGrid,
  Search,
} from 'lucide-react'
import { useInbox, useNotifications } from '../lib/hooks'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import EmptyState from '../components/EmptyState'
import DashboardLoadingState from '../components/DashboardLoadingState'
import { supabase } from '../lib/supabase'
import { getMyInvites, acceptInvite, declineInvite, RUOM_ROLES } from '../lib/ruomService'
import { getMasteryNotificationTitle } from '../data/masteryOpen'

function notificationLabel(notificationOrType, sender) {
  const type = typeof notificationOrType === 'string' ? notificationOrType : notificationOrType?.type
  const payload = typeof notificationOrType === 'object' ? notificationOrType?.payload : null
  const name = sender?.full_name || (sender?.username ? `@${sender.username}` : null) || 'Someone'
  if (type === 'comment') return `${name} commented`
  if (type === 'invitation') return `${name} shared a Ruom with you`
  if (type === 'invitation_accepted') return `${name} accepted your invitation`
  if (type === 'ruom_opened') return `${name} opened your Ruom`
  if (type === 'mastery_complete') return getMasteryNotificationTitle(payload?.challenge_id)
  return type
}

function notificationIcon(type) {
  if (type === 'comment') return MessageCircle
  if (type === 'invitation') return Share2
  if (type === 'invitation_accepted') return CheckCircle2
  if (type === 'ruom_opened') return LayoutGrid
  return FileText
}

function formatTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now - d
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function getInitials(name, username) {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    return name.slice(0, 2).toUpperCase()
  }
  if (username) return username.slice(0, 2).toUpperCase()
  return '?'
}

export default function DashboardInbox() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const { items, loading, unreadCount, markRead, markAllRead } = useInbox()
  const { items: notifications, markRead: markNotificationRead } = useNotifications()
  const navigate = useNavigate()
  const [senderProfiles, setSenderProfiles] = useState({})
  const [notificationSenders, setNotificationSenders] = useState({})
  const [invites, setInvites] = useState([])
  const [invitesLoading, setInvitesLoading] = useState(false)
  const [inviteActionId, setInviteActionId] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchInputRef = useRef(null)

  useEffect(() => {
    if (searchOpen && searchInputRef.current) searchInputRef.current.focus()
  }, [searchOpen])

  useEffect(() => {
    if (!user?.id) return
    setInvitesLoading(true)
    getMyInvites(user.id).then((data) => {
      setInvites(data || [])
      setInvitesLoading(false)
    })
  }, [user?.id])

  const handleAcceptInvite = async (inv) => {
    setInviteActionId(inv.id)
    const { member, error } = await acceptInvite(inv.id, user.id)
    setInviteActionId(null)
    if (error) {
      showToast(error, 'error')
      return
    }
    setInvites((prev) => prev.filter((i) => i.id !== inv.id))
    showToast(`You joined as ${RUOM_ROLES[inv.role]?.label || inv.role}`, 'success')
    if (inv.ruoms?.slug) navigate(`/r/${inv.ruoms.slug}`)
  }

  const handleDeclineInvite = async (inv) => {
    setInviteActionId(inv.id)
    const { error } = await declineInvite(inv.id, user.id)
    setInviteActionId(null)
    if (error) {
      showToast(error, 'error')
      return
    }
    setInvites((prev) => prev.filter((i) => i.id !== inv.id))
    showToast('Invite declined', 'success')
  }

  const isUnread = (item) => item.read_at == null

  const inviteRuomIds = useMemo(() => new Set(invites.map((i) => i.ruom_id)), [invites])

  const feed = useMemo(() => {
    const entries = []
    invites.forEach((inv) => {
      entries.push({
        type: 'invite',
        id: `inv-${inv.id}`,
        created_at: inv.created_at,
        invite: inv,
      })
    })
    items.forEach((item) => {
      entries.push({
        type: 'inbox',
        id: `inbox-${item.id}`,
        created_at: item.created_at,
        item,
      })
    })
    notifications.forEach((n) => {
      if (n.type === 'invitation' && inviteRuomIds.has(n.ruom_id)) return
      entries.push({
        type: 'notification',
        id: `notif-${n.id}`,
        created_at: n.created_at,
        notification: n,
      })
    })
    entries.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    return entries
  }, [invites, items, notifications, inviteRuomIds])

  useEffect(() => {
    const ids = [...new Set(items.map((i) => i.sender_id).filter(Boolean))]
    if (ids.length === 0) return
    supabase.from('profiles').select('id, full_name, username, avatar_url').in('id', ids).then(({ data }) => {
      const map = {}
      ;(data || []).forEach((p) => { map[p.id] = p })
      setSenderProfiles(map)
    })
  }, [items])

  useEffect(() => {
    const ids = [...new Set(notifications.map((n) => n.sender_id).filter(Boolean))]
    if (ids.length === 0) return
    supabase.from('profiles').select('id, full_name, username, avatar_url').in('id', ids).then(({ data }) => {
      const map = {}
      ;(data || []).forEach((p) => { map[p.id] = p })
      setNotificationSenders(map)
    })
  }, [notifications])

  const handleClickInbox = (item) => {
    if (isUnread(item)) markRead(item.id)
    if (item.ruoms?.slug) navigate(`/r/${item.ruoms.slug}`)
  }

  const handleClickNotification = (n) => {
    if (!n.read_at) markNotificationRead(n.id)
    if (n.type === 'mastery_complete') {
      navigate('/dashboard/mastery')
      return
    }
    const slug = n.ruoms?.slug || n.payload?.slug
    if (slug) navigate(`/r/${slug}${n.comment_id ? '?comment=' + n.comment_id : ''}`)
  }

  const filteredFeed = useMemo(() => {
    if (!searchQuery.trim()) return feed
    const q = searchQuery.trim().toLowerCase()
    return feed.filter((entry) => {
      if (entry.type === 'invite') {
        const inv = entry.invite
        const name = (inv.inviter?.full_name || inv.inviter?.username || '').toLowerCase()
        const title = (inv.ruoms?.title || '').toLowerCase()
        return name.includes(q) || title.includes(q)
      }
      if (entry.type === 'inbox') {
        const sender = senderProfiles[entry.item.sender_id]
        const name = (sender?.full_name || sender?.username || '').toLowerCase()
        const title = (entry.item.ruoms?.title || '').toLowerCase()
        return name.includes(q) || title.includes(q)
      }
      if (entry.type === 'notification') {
        const sender = entry.notification.sender_id ? notificationSenders[entry.notification.sender_id] : null
        const label = notificationLabel(entry.notification, sender).toLowerCase()
        const title = (entry.notification.ruoms?.title || '').toLowerCase()
        return label.includes(q) || title.includes(q)
      }
      return false
    })
  }, [feed, searchQuery, senderProfiles, notificationSenders])

  const isEmpty = !invitesLoading && !loading && invites.length === 0 && feed.filter((e) => e.type !== 'invite').length === 0

  const showMarkAllRead = unreadCount > 0

  return (
    <>
      <header className="dashboard-header" style={styles.header}>
        <h1 style={styles.title}>Inbox</h1>
        {showMarkAllRead && (
          <button type="button" style={styles.markAllReadBtn} onClick={markAllRead}>
            Mark all as read
          </button>
        )}
      </header>

      <div style={styles.filtersRow}>
        <div className={`dashboard-my-ruoms-search-wrap ${searchOpen ? 'is-open' : ''}`} style={styles.searchWrap}>
          <button
            type="button"
            className="dashboard-my-ruoms-search-trigger"
            style={styles.searchTrigger}
            onClick={() => setSearchOpen((o) => !o)}
            aria-label={searchOpen ? 'Close search' : 'Open search'}
            aria-expanded={searchOpen}
          >
            <Search size={20} aria-hidden />
          </button>
          <div className="dashboard-my-ruoms-search-inner" style={styles.searchInner}>
            <Search size={18} style={styles.searchIcon} aria-hidden />
            <input
              ref={searchInputRef}
              type="search"
              placeholder="Search Inbox"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onBlur={() => { if (!searchQuery.trim()) setSearchOpen(false) }}
              onKeyDown={(e) => { if (e.key === 'Escape') { setSearchOpen(false); e.target.blur() } }}
              className="dashboard-my-ruoms-search-input"
              style={styles.searchInput}
              aria-label="Search Inbox"
            />
            <button
              type="button"
              className="dashboard-my-ruoms-search-close"
              style={styles.searchClose}
              onClick={() => { setSearchOpen(false); setSearchQuery('') }}
              aria-label="Close search"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      </div>

      {invitesLoading || loading ? (
        <DashboardLoadingState type="inbox" />
      ) : isEmpty ? (
        <EmptyState type="inbox" title="No items" subtitle="Ruoms shared with you will appear here." />
      ) : (
        <div style={styles.feed}>
          {filteredFeed.map((entry) => {
            if (entry.type === 'invite') {
              const inv = entry.invite
              const inviter = inv.inviter
              const name = inviter?.full_name || (inviter?.username ? `@${inviter.username}` : null) || 'Someone'
              const ruomTitle = inv.ruoms?.title || 'Ruom'
              const ruomCover = inv.ruoms?.user_logo_url
              return (
                <div key={entry.id} style={styles.inviteCard}>
                  <div style={styles.inviteCardInner}>
                    <div style={styles.inviteIconBadge}>
                      <UserPlus size={20} style={{ color: 'var(--dash-accent)' }} />
                    </div>
                    <div style={styles.inviteAvatarWrap}>
                      {inviter?.avatar_url ? (
                        <img src={inviter.avatar_url} alt="" style={styles.inviteAvatar} />
                      ) : (
                        <span style={styles.inviteAvatarFallback}>{getInitials(inviter?.full_name, inviter?.username)}</span>
                      )}
                    </div>
                    <div style={styles.inviteText}>
                      <span style={styles.inviteLine1}>{name} wants to work with you</span>
                      <span style={styles.inviteLine2}>on "{ruomTitle}"</span>
                    </div>
                    {ruomCover && (
                      <div style={styles.inviteRuomPreview}>
                        <img src={ruomCover} alt="" style={styles.inviteRuomPreviewImg} />
                      </div>
                    )}
                    {!ruomCover && (
                      <div style={styles.inviteRuomPlaceholder}>
                        <LayoutGrid size={20} style={{ color: 'var(--dash-text-muted)' }} />
                      </div>
                    )}
                  </div>
                  <div style={styles.inviteActions}>
                    <button
                      type="button"
                      className="dashboard-btn-primary"
                      style={styles.inviteAcceptBtn}
                      disabled={inviteActionId === inv.id}
                      onClick={() => handleAcceptInvite(inv)}
                    >
                      <Check size={16} />
                      {inviteActionId === inv.id ? '…' : 'Accept'}
                    </button>
                    <button
                      type="button"
                      style={styles.inviteDeclineBtn}
                      disabled={inviteActionId === inv.id}
                      onClick={() => handleDeclineInvite(inv)}
                    >
                      <X size={16} />
                      Decline
                    </button>
                  </div>
                </div>
              )
            }

            if (entry.type === 'inbox') {
              const item = entry.item
              const ruom = item.ruoms || {}
              const coverUrl = ruom.user_logo_url
              const sender = senderProfiles[item.sender_id]
              const displayName = sender?.full_name || (sender?.username ? `@${sender.username}` : null) || 'Unknown'
              return (
                <button
                  key={entry.id}
                  type="button"
                  style={{
                    ...styles.messageRow,
                    ...(isUnread(item) ? styles.messageRowUnread : {}),
                  }}
                  onClick={() => handleClickInbox(item)}
                >
                  <div style={styles.avatarWrap}>
                    {sender?.avatar_url ? (
                      <img src={sender.avatar_url} alt="" style={styles.avatarImg} />
                    ) : (
                      <span style={styles.avatarFallback}>{getInitials(sender?.full_name, sender?.username)}</span>
                    )}
                  </div>
                  <div style={styles.previewWrap}>
                    {coverUrl ? (
                      <img src={coverUrl} alt="" style={styles.previewImg} />
                    ) : (
                      <div style={styles.previewPlaceholder}>
                        <FileText size={22} style={{ color: 'var(--dash-text-muted)' }} />
                      </div>
                    )}
                  </div>
                  <div style={styles.messageContent}>
                    <span style={styles.messageName}>{displayName}</span>
                    <span style={styles.messageTitle}>{ruom.title || 'Ruom'}</span>
                    <span style={styles.messageTime}>
                      <Clock size={12} style={styles.messageTimeIcon} />
                      {formatTime(item.created_at)}
                    </span>
                  </div>
                  <ChevronRight size={18} style={styles.chevron} />
                </button>
              )
            }

            const n = entry.notification
            const slug = n.ruoms?.slug || n.payload?.slug
            const sender = n.sender_id ? notificationSenders[n.sender_id] : null
            const ruom = n.ruoms || {}
            const coverUrl = ruom?.user_logo_url
            const NotifIcon = notificationIcon(n.type)
            return (
              <button
                key={entry.id}
                type="button"
                style={{
                  ...styles.messageRow,
                  ...(n.read_at ? {} : styles.messageRowUnread),
                }}
                onClick={() => handleClickNotification(n)}
              >
                <div style={styles.avatarWrap}>
                  {sender?.avatar_url ? (
                    <img src={sender.avatar_url} alt="" style={styles.avatarImg} />
                  ) : sender ? (
                    <span style={styles.avatarFallback}>{getInitials(sender.full_name, sender.username)}</span>
                  ) : (
                    <span style={styles.avatarFallbackIcon}>
                      <NotifIcon size={18} style={{ color: 'var(--dash-text-muted)' }} />
                    </span>
                  )}
                </div>
                <div style={styles.previewWrap}>
                  {coverUrl ? (
                    <img src={coverUrl} alt="" style={styles.previewImg} />
                  ) : (
                    <div style={styles.previewPlaceholder}>
                      <NotifIcon size={22} style={{ color: 'var(--dash-text-muted)' }} />
                    </div>
                  )}
                </div>
                <div style={styles.messageContent}>
                  <span style={styles.messageName}>{notificationLabel(n, sender)}</span>
                  <span style={styles.messageTitle}>{ruom?.title || (slug ? 'Ruom' : '')}</span>
                  <span style={styles.messageTime}>
                    <Clock size={12} style={styles.messageTimeIcon} />
                    {formatTime(n.created_at)}
                  </span>
                </div>
                <ChevronRight size={18} style={styles.chevron} />
              </button>
            )
          })}
        </div>
      )}
    </>
  )
}

const styles = {
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' },
  title: { fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--dash-text)', letterSpacing: '-0.02em' },
  markAllReadBtn: {
    fontSize: '0.875rem',
    fontWeight: 500,
    color: 'var(--dash-accent)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '0.25rem 0.5rem',
  },
  filtersRow: { display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' },
  searchWrap: { display: 'flex', alignItems: 'center', position: 'relative' },
  searchTrigger: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    width: 40, height: 40, padding: 0, border: 'none', borderRadius: 8,
    background: 'var(--dash-bg)', color: 'var(--dash-text-muted)', cursor: 'pointer', flexShrink: 0,
  },
  searchInner: { position: 'relative', display: 'flex', alignItems: 'center' },
  searchIcon: {
    position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
    color: 'var(--dash-text-muted)', pointerEvents: 'none', flexShrink: 0,
  },
  searchInput: {
    width: 220, padding: '0.55rem 2rem 0.55rem 2.25rem', fontSize: '0.9rem',
    color: 'var(--dash-text)', backgroundColor: 'var(--dash-bg)', border: 'none',
    borderRadius: 8, outline: 'none',
  },
  searchClose: {
    position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    width: 28, height: 28, padding: 0, border: 'none', borderRadius: 6,
    background: 'transparent', color: 'var(--dash-text-muted)', cursor: 'pointer',
  },
  empty: { color: 'var(--dash-text-muted)', fontSize: '0.95rem' },
  feed: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },

  skeletonWrap: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  skeletonRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    padding: '1rem 1.25rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 12,
  },
  skeletonAvatar: {
    width: 40,
    height: 40,
    borderRadius: '50%',
    backgroundColor: 'var(--dash-border)',
    opacity: 0.4,
    flexShrink: 0,
  },
  skeletonContent: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  skeletonLine: {
    height: 14,
    borderRadius: 6,
    backgroundColor: 'var(--dash-border)',
    opacity: 0.4,
  },

  inviteCard: {
    padding: '1.25rem 1.5rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 12,
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    borderLeft: '4px solid var(--dash-accent)',
  },
  inviteCardInner: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  inviteIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(58, 134, 255, 0.12)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  inviteAvatarWrap: { flexShrink: 0, width: 40, height: 40, borderRadius: '50%', overflow: 'hidden' },
  inviteAvatar: { width: '100%', height: '100%', objectFit: 'cover' },
  inviteAvatarFallback: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    fontSize: '0.8rem',
    fontWeight: 600,
  },
  inviteText: { flex: 1, minWidth: 0 },
  inviteLine1: { fontSize: '0.9375rem', fontWeight: 600, color: 'var(--dash-text)', display: 'block', marginBottom: '0.15rem' },
  inviteLine2: { fontSize: '0.875rem', color: 'var(--dash-text-muted)' },
  inviteRuomPreview: {
    flexShrink: 0,
    width: 56,
    height: 56,
    borderRadius: 10,
    overflow: 'hidden',
    border: '1px solid var(--dash-border)',
  },
  inviteRuomPreviewImg: { width: '100%', height: '100%', objectFit: 'cover' },
  inviteRuomPlaceholder: {
    flexShrink: 0,
    width: 56,
    height: 56,
    borderRadius: 10,
    border: '1px solid var(--dash-border)',
    backgroundColor: 'var(--dash-bg)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteActions: { display: 'flex', gap: '0.5rem', flexShrink: 0 },
  inviteAcceptBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
    fontWeight: 600,
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    transition: 'background-color 0.15s',
  },
  inviteDeclineBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
    fontWeight: 500,
    backgroundColor: 'var(--dash-card)',
    color: 'var(--dash-text-muted)',
    border: '1px solid var(--dash-border)',
    borderRadius: 8,
    cursor: 'pointer',
    transition: 'border-color 0.15s, color 0.15s',
  },

  messageRow: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    padding: '0.875rem 1.25rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 12,
    cursor: 'pointer',
    textAlign: 'left',
    position: 'relative',
    transition: 'background-color 0.15s, border-color 0.15s, box-shadow 0.15s',
    boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
  },
  messageRowUnread: {
    backgroundColor: 'var(--dash-card)',
    borderColor: 'rgba(58, 134, 255, 0.28)',
    boxShadow: '0 1px 3px rgba(58, 134, 255, 0.08), 0 0 0 1px rgba(58, 134, 255, 0.12)',
  },
  avatarWrap: {
    flexShrink: 0,
    width: 40,
    height: 40,
    borderRadius: '50%',
    overflow: 'hidden',
    border: '1px solid var(--dash-border)',
  },
  avatarImg: { width: '100%', height: '100%', objectFit: 'cover' },
  avatarFallback: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--dash-bg)',
    color: 'var(--dash-text-muted)',
    fontSize: '0.75rem',
    fontWeight: 600,
  },
  avatarFallbackIcon: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--dash-bg)',
    color: 'var(--dash-text-muted)',
  },
  previewWrap: {
    flexShrink: 0,
    width: 52,
    height: 52,
    borderRadius: 10,
    overflow: 'hidden',
    border: '1px solid var(--dash-border)',
    backgroundColor: 'var(--dash-bg)',
  },
  previewImg: { width: '100%', height: '100%', objectFit: 'cover' },
  previewPlaceholder: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageContent: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem',
  },
  messageName: { fontSize: '0.9375rem', fontWeight: 600, color: 'var(--dash-text)' },
  messageTitle: { fontSize: '0.875rem', color: 'var(--dash-text-muted)' },
  messageTime: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    fontSize: '0.75rem',
    color: 'var(--dash-text-muted)',
    marginTop: '0.15rem',
  },
  messageTimeIcon: { flexShrink: 0, opacity: 0.8 },
  chevron: { flexShrink: 0, color: 'var(--dash-text-muted)', opacity: 0.7 },
}
