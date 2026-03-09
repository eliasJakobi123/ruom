import { useState, useEffect, useRef, useCallback } from 'react'
import { X, Send, Paperclip, MessageCircle, MessageSquare } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

const CHAT_WIDTH = 360
const CLOSE_DURATION_MS = 300
const SIDEBAR_INSET = 24
const SIDEBAR_TOP_INSET = 12

function renderContentWithMentions(text) {
  if (!text || typeof text !== 'string') return null
  const parts = text.split(/(@[a-z0-9_]+)/gi)
  return parts.map((part, i) => {
    if (/^@[a-z0-9_]+$/i.test(part)) {
      return <span key={i} className="ruom-chat-mention" style={mentionStyle}>{part}</span>
    }
    return <span key={i}>{part}</span>
  })
}

const mentionStyle = {
  color: 'var(--dash-accent)',
  fontWeight: 600,
}

export default function RuomChatSidebar({ isOpen, onClose, ruomId, ownerId, allFiles = [], slug, highlightCommentId }) {
  const { theme } = useTheme()
  const { user } = useAuth()
  const [comments, setComments] = useState([])
  const [profiles, setProfiles] = useState({})
  const [content, setContent] = useState('')
  const [sending, setSending] = useState(false)
  const [showFilePicker, setShowFilePicker] = useState(false)
  const [attachedFileIds, setAttachedFileIds] = useState([])
  const [isClosing, setIsClosing] = useState(false)
  const listRef = useRef(null)

  const fetchComments = useCallback(() => {
    if (!ruomId) return
    supabase
      .from('ruom_comments')
      .select('id, user_id, content, metadata, created_at, parent_id')
      .eq('ruom_id', ruomId)
      .is('parent_id', null)
      .order('created_at', { ascending: true })
      .then(({ data }) => setComments(data || []))
  }, [ruomId])

  useEffect(() => {
    fetchComments()
  }, [fetchComments])

  useEffect(() => {
    const channel = supabase
      .channel(`ruom_comments:${ruomId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ruom_comments', filter: `ruom_id=eq.${ruomId}` }, () => {
        fetchComments()
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [ruomId, fetchComments])

  useEffect(() => {
    const ids = [...new Set(comments.map((c) => c.user_id).filter(Boolean))]
    if (ids.length === 0) return
    supabase.from('profiles').select('id, full_name, username, avatar_url').in('id', ids).then(({ data }) => {
      const map = {}
      ;(data || []).forEach((p) => { map[p.id] = p })
      setProfiles(map)
    })
  }, [comments])

  useEffect(() => {
    if (isOpen && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [isOpen, comments])

  useEffect(() => {
    if (highlightCommentId && listRef.current) {
      const el = listRef.current.querySelector(`#comment-${highlightCommentId}`)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [highlightCommentId, comments])

  useEffect(() => {
    if (!isOpen) setIsClosing(false)
  }, [isOpen])

  const handleClose = () => {
    if (isClosing) return
    setIsClosing(true)
  }

  useEffect(() => {
    if (!isClosing) return
    const t = setTimeout(() => {
      onClose?.()
      setIsClosing(false)
    }, CLOSE_DURATION_MS)
    return () => clearTimeout(t)
  }, [isClosing, onClose])

  const handleSend = async () => {
    if (!user || !ruomId || !content.trim()) return
    setSending(true)
    try {
      const metadata = {}
      if (attachedFileIds.length > 0) metadata.file_refs = attachedFileIds
      const mentions = (content.match(/@[a-z0-9_]+/gi) || []).map((m) => m.slice(1).toLowerCase())
      let mentionIds = []
      if (mentions.length > 0) {
        const { data: profs } = await supabase.from('profiles').select('id').in('username', mentions)
        if (profs?.length) {
          mentionIds = profs.map((p) => p.id)
          metadata.mentions = mentionIds
        }
      }
      const { data: newComment } = await supabase.from('ruom_comments').insert({
        ruom_id: ruomId,
        user_id: user.id,
        content: content.trim(),
        metadata: Object.keys(metadata).length ? metadata : undefined,
      }).select('id').single()

      const notifyUserIds = new Set()
      if (ownerId && ownerId !== user.id) notifyUserIds.add(ownerId)
      mentionIds.forEach((id) => id !== user.id && notifyUserIds.add(id))
      const toNotify = [...notifyUserIds]
      if (toNotify.length > 0 && newComment) {
        const rows = toNotify.map((uid) => ({
          user_id: uid,
          type: 'comment',
          ruom_id: ruomId,
          comment_id: newComment.id,
          sender_id: user.id,
          payload: { slug },
        }))
        await supabase.rpc('insert_notifications_bulk', { p_rows: rows })
      }
      setContent('')
      setAttachedFileIds([])
      fetchComments()
    } catch (e) {
      console.error(e)
    } finally {
      setSending(false)
    }
  }

  const toggleFile = (fileId) => {
    setAttachedFileIds((prev) =>
      prev.includes(fileId) ? prev.filter((id) => id !== fileId) : [...prev, fileId]
    )
  }

  const avatarLetters = (p) => {
    const n = p?.full_name?.trim() || p?.username || '?'
    return n.replace(/^@/, '').slice(0, 2).toUpperCase()
  }

  const visible = isOpen || isClosing
  const sidebarWidth = visible ? CHAT_WIDTH : 0

  return (
    <div
      className={`ruom-chat-sidebar-wrap ${visible ? 'ruom-chat-sidebar-wrap--open' : ''} ${isClosing ? 'ruom-chat-sidebar-wrap--closing' : ''}`}
      data-theme={theme}
      style={{
        ...styles.wrap,
        ...(visible ? styles.wrapOpen : {}),
        width: sidebarWidth,
        minWidth: sidebarWidth,
        opacity: isClosing ? 0 : undefined,
        ...(visible ? {} : { height: 0, minHeight: 0 }),
      }}
    >
      <aside className="ruom-chat-sidebar" style={styles.sidebar}>
        <div style={styles.header}>
          <div style={styles.headerTitle}>
            <MessageSquare size={18} style={styles.headerIcon} />
            <h3 style={styles.title}>Discussion</h3>
          </div>
          <button type="button" className="ruom-chat-close-btn" style={styles.closeBtn} onClick={handleClose} aria-label="Close">
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <div ref={listRef} style={styles.list}>
          {comments.length === 0 ? (
            <div style={styles.empty}>
              <p style={styles.emptyTitle}>No messages yet</p>
              <p style={styles.emptyText}>Start the conversation with your team.</p>
            </div>
          ) : (
            comments.map((c) => {
              const p = profiles[c.user_id]
              const name = p?.full_name?.trim() || (p?.username ? `@${p.username}` : 'Unknown')
              const fileRefs = c.metadata?.file_refs || []
              const isHighlighted = highlightCommentId === c.id
              return (
                <div key={c.id} style={{ ...styles.comment, ...(isHighlighted ? styles.commentHighlighted : {}) }} id={`comment-${c.id}`}>
                  <div style={styles.commentHeader}>
                    <span style={styles.commentAvatar}>{avatarLetters(p)}</span>
                    <span style={styles.commentName}>{name}</span>
                    <span style={styles.commentTime}>
                      {new Date(c.created_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                    </span>
                  </div>
                  <p style={styles.commentContent}>{renderContentWithMentions(c.content)}</p>
                  {fileRefs.length > 0 && (
                    <div style={styles.fileRefs}>
                      {fileRefs.map((fid) => {
                        const f = allFiles.find((x) => x.id === fid)
                        return f ? (
                          <span key={fid} style={styles.fileRef}>
                            <Paperclip size={12} style={{ flexShrink: 0, opacity: 0.7 }} />
                            {f.file_name}
                          </span>
                        ) : null
                      })}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>

        {user ? (
          <div style={styles.inputArea}>
            {attachedFileIds.length > 0 && (
              <div style={styles.attached}>
                {attachedFileIds.map((fid) => {
                  const f = allFiles.find((x) => x.id === fid)
                  return f ? (
                    <span key={fid} style={styles.attachedTag}>
                      <Paperclip size={12} style={{ flexShrink: 0, opacity: 0.7 }} />
                      <span style={styles.attachedTagName}>{f.file_name}</span>
                      <button type="button" className="ruom-chat-attached-remove" style={styles.attachedTagRemove} onClick={() => toggleFile(fid)} aria-label="Remove">
                        <X size={12} strokeWidth={2.5} />
                      </button>
                    </span>
                  ) : null
                })}
              </div>
            )}
            <div className="ruom-chat-compose" style={styles.composeWrap}>
              <button
                type="button"
                className="ruom-chat-attach-btn"
                style={styles.iconBtn}
                onClick={() => setShowFilePicker(!showFilePicker)}
                title="Attach file"
                aria-label="Attach file"
              >
                <Paperclip size={18} strokeWidth={2} />
              </button>
              {showFilePicker && (
                <div style={styles.filePicker}>
                  <div style={styles.filePickerHeader}>Attach from Ruom</div>
                  {allFiles.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`ruom-chat-file-item ${attachedFileIds.includes(f.id) ? 'ruom-chat-file-item--active' : ''}`}
                      style={{
                        ...styles.filePickerItem,
                        ...(attachedFileIds.includes(f.id) ? styles.filePickerItemActive : {}),
                      }}
                      onClick={() => { toggleFile(f.id); setShowFilePicker(false) }}
                    >
                      {f.file_name}
                    </button>
                  ))}
                  {allFiles.length === 0 && <p style={styles.filePickerEmpty}>No files in this Ruom</p>}
                </div>
              )}
              <input
                type="text"
                className="ruom-chat-input"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                placeholder="Write a message…"
                style={styles.input}
                aria-label="Message"
              />
              <button
                type="button"
                className="ruom-chat-send-btn"
                style={{
                  ...styles.sendBtn,
                  ...(!content.trim() || sending ? styles.sendBtnDisabled : {}),
                }}
                onClick={handleSend}
                disabled={!content.trim() || sending}
                title="Send message"
                aria-label="Send message"
              >
                <Send size={20} strokeWidth={2.25} style={{ display: 'block' }} />
              </button>
            </div>
          </div>
        ) : (
          <div style={styles.guestPrompt}>
            <div style={styles.guestPromptIcon}>
              <MessageCircle size={28} strokeWidth={1.5} />
            </div>
            <p style={styles.guestPromptTitle}>Join the conversation</p>
            <p style={styles.guestPromptText}>Create an account and send messages to the creator.</p>
            <div style={styles.guestPromptActions}>
              <a href={`/auth?signup=1&redirect=/r/${slug}`} className="ruom-chat-guest-primary" style={styles.guestPromptPrimary}>
                Create account
              </a>
              <a href={`/auth?redirect=/r/${slug}`} className="ruom-chat-guest-secondary" style={styles.guestPromptSecondary}>
                Sign in to send messages
              </a>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}

const styles = {
  wrap: {
    flexShrink: 0,
    overflow: 'hidden',
    transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease-out',
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    height: '100%',
  },
  wrapOpen: {
    position: 'fixed',
    top: SIDEBAR_TOP_INSET,
    right: SIDEBAR_INSET,
    bottom: SIDEBAR_INSET,
    height: 'auto',
    zIndex: 99,
  },
  sidebar: {
    width: CHAT_WIDTH,
    minWidth: CHAT_WIDTH,
    flex: 1,
    minHeight: 0,
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderLeft: '1px solid var(--dash-border)',
    borderRadius: '12px 0 0 12px',
    boxShadow: '-4px 0 24px rgba(0,0,0,0.06), 0 0 1px rgba(0,0,0,0.04)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem 1.25rem',
    borderBottom: '1px solid var(--dash-border)',
    backgroundColor: 'var(--dash-bg)',
  },
  headerTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  headerIcon: {
    flexShrink: 0,
    color: 'var(--dash-accent)',
    opacity: 0.9,
  },
  title: { margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--dash-text)', letterSpacing: '-0.01em' },
  closeBtn: {
    padding: '0.5rem',
    border: 'none',
    background: 'none',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
    borderRadius: 8,
    transition: 'color 0.15s, background-color 0.15s',
  },
  list: {
    flex: 1,
    overflowY: 'auto',
    padding: '1rem 1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  empty: {
    margin: 'auto',
    textAlign: 'center',
    padding: '2rem 1rem',
  },
  emptyTitle: {
    margin: '0 0 0.25rem 0',
    fontSize: '0.95rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
  },
  emptyText: {
    margin: 0,
    fontSize: '0.875rem',
    color: 'var(--dash-text-muted)',
    lineHeight: 1.4,
  },
  comment: {
    padding: '0.875rem 1rem',
    backgroundColor: 'var(--dash-bg)',
    borderRadius: 10,
    border: '1px solid var(--dash-border)',
    transition: 'border-color 0.15s, box-shadow 0.15s',
  },
  commentHighlighted: {
    borderColor: 'var(--dash-accent)',
    boxShadow: '0 0 0 2px rgba(58, 134, 255, 0.2)',
  },
  commentHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.4rem',
  },
  commentAvatar: {
    width: 28,
    height: 28,
    borderRadius: '50%',
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    fontSize: '0.7rem',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  commentName: { fontSize: '0.8125rem', fontWeight: 600, color: 'var(--dash-text)' },
  commentTime: { fontSize: '0.75rem', color: 'var(--dash-text-muted)', marginLeft: 'auto', fontWeight: 400 },
  commentContent: { margin: 0, fontSize: '0.875rem', color: 'var(--dash-text)', whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.45 },
  fileRefs: { marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.35rem' },
  fileRef: {
    fontSize: '0.75rem',
    color: 'var(--dash-text-muted)',
    padding: '0.25rem 0.5rem',
    backgroundColor: 'var(--dash-card)',
    borderRadius: 6,
    border: '1px solid var(--dash-border)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
  },
  inputArea: {
    padding: '1rem 1.25rem',
    borderTop: '1px solid var(--dash-border)',
    backgroundColor: 'var(--dash-bg)',
  },
  attached: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    marginBottom: '0.75rem',
  },
  attachedTag: {
    fontSize: '0.8125rem',
    padding: '0.35rem 0.6rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 8,
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
  },
  attachedTagName: {
    maxWidth: 140,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  attachedTagRemove: {
    padding: 2,
    border: 'none',
    background: 'none',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
    borderRadius: 4,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'color 0.15s, background-color 0.15s',
  },
  composeWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    position: 'relative',
    padding: '0.5rem 0.75rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    transition: 'border-color 0.15s, box-shadow 0.15s',
  },
  iconBtn: {
    padding: '0.5rem',
    border: 'none',
    background: 'none',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
    borderRadius: 8,
    flexShrink: 0,
    transition: 'color 0.15s, background-color 0.15s',
  },
  filePicker: {
    position: 'absolute',
    bottom: '100%',
    left: 0,
    right: 0,
    marginBottom: '0.5rem',
    maxHeight: 180,
    overflowY: 'auto',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
    display: 'flex',
    flexDirection: 'column',
    gap: 0,
  },
  filePickerHeader: {
    padding: '0.6rem 1rem',
    fontSize: '0.75rem',
    fontWeight: 600,
    color: 'var(--dash-text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    borderBottom: '1px solid var(--dash-border)',
  },
  filePickerItem: {
    padding: '0.6rem 1rem',
    border: 'none',
    background: 'none',
    borderRadius: 0,
    fontSize: '0.875rem',
    color: 'var(--dash-text)',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background-color 0.1s',
  },
  filePickerItemActive: {
    backgroundColor: 'rgba(58, 134, 255, 0.1)',
    color: 'var(--dash-accent)',
    fontWeight: 500,
  },
  filePickerEmpty: { fontSize: '0.85rem', color: 'var(--dash-text-muted)', margin: '0.75rem 1rem' },
  input: {
    flex: 1,
    minWidth: 0,
    padding: '0.5rem 0',
    border: 'none',
    background: 'none',
    fontSize: '0.9rem',
    color: 'var(--dash-text)',
    outline: 'none',
  },
  sendBtn: {
    width: 40,
    height: 40,
    padding: 0,
    border: 'none',
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    borderRadius: 10,
    cursor: 'pointer',
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background-color 0.15s, opacity 0.15s, transform 0.15s',
  },
  sendBtnDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
  guestPrompt: {
    padding: '1.25rem 1.25rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.75rem',
    borderTop: '1px solid var(--dash-border)',
  },
  guestPromptIcon: {
    width: 48,
    height: 48,
    borderRadius: '50%',
    backgroundColor: 'rgba(58, 134, 255, 0.12)',
    color: 'var(--dash-accent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestPromptTitle: {
    margin: 0,
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    textAlign: 'center',
  },
  guestPromptText: {
    margin: 0,
    fontSize: '0.9rem',
    color: 'var(--dash-text-muted)',
    textAlign: 'center',
    lineHeight: 1.4,
  },
  guestPromptActions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    width: '100%',
  },
  guestPromptPrimary: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.6rem 1rem',
    fontSize: '0.95rem',
    fontWeight: 600,
    color: '#fff',
    backgroundColor: 'var(--dash-accent)',
    borderRadius: 10,
    textDecoration: 'none',
    transition: 'background-color 0.2s',
  },
  guestPromptSecondary: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.5rem 1rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--dash-accent)',
    backgroundColor: 'transparent',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    textDecoration: 'none',
    transition: 'background-color 0.2s, border-color 0.2s',
  },
}
