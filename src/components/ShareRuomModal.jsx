import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { createPortal } from 'react-dom'
import { X, Link2, Users, Copy, CheckSquare, Square } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { sendRuomToContacts } from '../lib/ruomService'

const CLOSE_DURATION = 200

export default function ShareRuomModal({ isOpen, onClose, onCopyLink, onShareToContacts, onPreviewAsVisitor, slug, ruomId, userId, contacts: contactsProp = [] }) {
  const { theme } = useTheme()
  const [mode, setMode] = useState('link')
  const [selectedContacts, setSelectedContacts] = useState([])
  const [isClosing, setIsClosing] = useState(false)
  const [sending, setSending] = useState(false)

  const shareLink = slug ? `${window.location.origin}/r/${slug}` : ''

  const toggleContact = (id) => {
    setSelectedContacts((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    )
  }

  useEffect(() => {
    if (isOpen) setIsClosing(false)
  }, [isOpen])

  const handleClose = (afterClose) => {
    if (isClosing) return
    setIsClosing(true)
    setTimeout(() => {
      onClose()
      if (typeof afterClose === 'function') afterClose()
    }, CLOSE_DURATION)
  }

  const handleCopyLink = () => {
    if (!shareLink) return
    navigator.clipboard?.writeText(shareLink).then(() => {
      onCopyLink?.()
      handleClose()
    })
  }

  const handleShareToContacts = async () => {
    if (!ruomId || !userId || selectedContacts.length === 0) return
    setSending(true)
    try {
      const { sent, total } = await sendRuomToContacts(ruomId, selectedContacts, userId)
      onShareToContacts?.({ sent, total })
      handleClose()
    } catch (e) {
      console.error(e)
      onShareToContacts?.({ error: e.message })
    } finally {
      setSending(false)
    }
  }

  const [contactProfiles, setContactProfiles] = useState({})
  useEffect(() => {
    const ids = contactsProp.map((c) => c.contact_user_id).filter(Boolean)
    if (ids.length === 0) return
    supabase.from('profiles').select('id, full_name, username').in('id', ids).then(({ data }) => {
      const map = {}
      ;(data || []).forEach((p) => { map[p.id] = p })
      setContactProfiles(map)
    })
  }, [contactsProp])

  const contacts = contactsProp.map((c) => {
    const p = contactProfiles[c.contact_user_id]
    const name = p?.full_name || (p?.username ? `@${p.username}` : c.display_name) || 'Contact'
    return {
      id: c.contact_user_id,
      name,
      handle: p?.username ? `@${p.username}` : '',
      initial: name.charAt(0).toUpperCase(),
    }
  })

  if (!isOpen && !isClosing) return null

  return createPortal(
    <div
      className={`create-space-modal-overlay share-modal-overlay dashboard-wrapper ${isClosing ? 'modal-overlay-out' : ''}`}
      data-theme={theme}
      style={styles.overlay}
      onClick={handleClose}
    >
      <div
        className={`create-space-modal share-modal ${isClosing ? 'modal-out' : ''}`}
        style={styles.modal}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" style={styles.closeBtn} onClick={handleClose} aria-label="Close">
          <X size={20} />
        </button>
        <h3 style={styles.title}>Share your Ruom</h3>

        <div style={styles.tabs}>
          <button
            type="button"
            className={`share-modal-tab ${mode === 'link' ? 'share-modal-tab-active' : ''}`}
            style={{ ...styles.tab, ...(mode === 'link' ? styles.tabActive : {}) }}
            onClick={() => setMode('link')}
          >
            <Link2 size={18} />
            Link
          </button>
          <button
            type="button"
            className={`share-modal-tab ${mode === 'username' ? 'share-modal-tab-active' : ''}`}
            style={{ ...styles.tab, ...(mode === 'username' ? styles.tabActive : {}) }}
            onClick={() => setMode('username')}
          >
            <Users size={18} />
            Contacts
          </button>
        </div>

        {mode === 'link' && (
          <div style={styles.section}>
            <p style={styles.hint}>Anyone with this link can view your Ruom.</p>
            <div style={styles.linkRow}>
              <input type="text" readOnly value={shareLink || 'Saving…'} style={styles.linkInput} />
              <button type="button" className="dashboard-btn-primary" style={styles.copyBtn} onClick={handleCopyLink} disabled={!shareLink}>
                <Copy size={18} />
                Copy link
              </button>
            </div>
            {onPreviewAsVisitor && (
              <button type="button" style={styles.previewBtn} onClick={() => handleClose(onPreviewAsVisitor)}>
                Preview as visitor
              </button>
            )}
          </div>
        )}

        {mode === 'username' && (
          <div style={styles.section}>
            <p style={styles.hint}>Share with your contacts.</p>
            {contacts.length === 0 ? (
              <p style={styles.emptyContacts}>No contacts. Add some in Profile.</p>
            ) : (
              <div style={styles.contactsList}>
                {contacts.map((c) => {
                  const checked = selectedContacts.includes(c.id)
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`share-modal-contact-item${checked ? ' is-selected' : ''}`}
                      style={{
                        ...styles.contactItem,
                        ...(checked ? styles.contactItemSelected : styles.contactItemUnselected),
                      }}
                      onClick={(e) => {
                        toggleContact(c.id)
                        e.currentTarget.blur()
                      }}
                    >
                      <span style={styles.contactAvatar}>
                        <span style={styles.contactAvatarText}>{c.initial}</span>
                      </span>
                      <span style={styles.contactText}>
                        <span style={styles.contactName}>{c.name}</span>
                        <span style={styles.contactHandle}>{c.handle}</span>
                      </span>
                      <span style={styles.contactCheckbox}>
                        {checked ? (
                          <CheckSquare size={18} style={{ color: 'var(--dash-accent)' }} />
                        ) : (
                          <Square size={18} style={{ color: 'var(--dash-text-muted)' }} />
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
            <button
              type="button"
              className="dashboard-btn-primary"
              style={styles.shareBtn}
              disabled={selectedContacts.length === 0 || sending}
              onClick={handleShareToContacts}
            >
              {sending ? 'Sending…' : 'Send to contacts'}
            </button>
          </div>
        )}

        <div style={styles.actions}>
          <button type="button" style={styles.cancelBtn} onClick={() => handleClose()}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    backdropFilter: 'blur(2px)',
    WebkitBackdropFilter: 'blur(2px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: 24,
  },
  modal: {
    position: 'relative',
    width: '100%',
    maxWidth: 440,
    padding: '2rem 1.75rem',
    backgroundColor: 'var(--dash-card)',
    borderRadius: 18,
    boxShadow: '0 24px 48px rgba(0, 0, 0, 0.2)',
    isolation: 'isolate',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
    border: 'none',
    background: 'none',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
    borderRadius: 8,
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    margin: '0 0 1.25rem 0',
  },
  tabs: {
    display: 'flex',
    gap: '0.75rem',
    marginBottom: '1.5rem',
  },
  tab: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.6rem 1rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--dash-text-muted)',
    backgroundColor: 'var(--dash-bg)',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
  tabActive: {
    color: 'var(--dash-text)',
    backgroundColor: 'var(--dash-border)',
  },
  section: {
    marginBottom: '1.5rem',
  },
  hint: {
    fontSize: '0.85rem',
    color: 'var(--dash-text-muted)',
    margin: '0 0 0.75rem 0',
  },
  emptyContacts: {
    fontSize: '0.9rem',
    color: 'var(--dash-text-muted)',
    marginBottom: '1rem',
  },
  linkRow: {
    display: 'flex',
    gap: '0.5rem',
  },
  linkInput: {
    flex: 1,
    padding: '0.75rem 1rem',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    fontSize: '0.9rem',
    color: 'var(--dash-text-muted)',
    backgroundColor: 'var(--dash-bg)',
    outline: 'none',
  },
  copyBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.75rem 1rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    color: '#fff',
    backgroundColor: '#3a86ff',
    border: 'none',
    borderRadius: 10,
    cursor: 'pointer',
  },
  shareBtn: {
    padding: '0.6rem 1rem',
    fontSize: '0.9rem',
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    marginTop: '0.5rem',
  },
  actions: {
    marginTop: '1rem',
  },
  cancelBtn: {
    padding: '0.5rem 1rem',
    backgroundColor: 'transparent',
    color: 'var(--dash-text-muted)',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: '0.9rem',
  },
  previewBtn: {
    display: 'block',
    width: '100%',
    marginTop: '0.75rem',
    padding: '0.6rem 1rem',
    fontSize: '0.875rem',
    fontWeight: 500,
    color: 'var(--dash-text-muted)',
    backgroundColor: 'transparent',
    border: '1px dashed var(--dash-border)',
    borderRadius: 10,
    cursor: 'pointer',
    transition: 'border-color 0.2s, background-color 0.2s, color 0.2s',
  },
  contactsList: {
    maxHeight: 220,
    marginBottom: '1rem',
    borderRadius: 12,
    border: '1px solid var(--dash-border)',
    backgroundColor: 'var(--dash-bg)',
    overflowY: 'auto',
    padding: '0.35rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  contactItem: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.6rem 0.75rem',
    borderRadius: 10,
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'border-color 0.2s, background-color 0.2s, box-shadow 0.2s',
  },
  contactItemUnselected: {
    border: '1px solid transparent',
    borderColor: 'transparent',
    backgroundColor: 'var(--dash-card)',
    boxShadow: 'none',
  },
  contactItemSelected: {
    border: '1px solid var(--dash-accent)',
    borderColor: 'var(--dash-accent)',
    backgroundColor: 'rgba(58, 134, 255, 0.06)',
    boxShadow: '0 0 0 1px rgba(58, 134, 255, 0.15)',
  },
  contactAvatar: {
    width: 40,
    height: 40,
    borderRadius: '50%',
    backgroundColor: 'var(--dash-accent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  contactAvatarText: {
    fontSize: '1rem',
    fontWeight: 600,
    color: '#fff',
  },
  contactText: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '0.15rem',
    minWidth: 0,
  },
  contactName: {
    fontSize: '0.95rem',
    color: 'var(--dash-text)',
    fontWeight: 600,
  },
  contactHandle: {
    fontSize: '0.8rem',
    color: 'var(--dash-text-muted)',
  },
  contactCheckbox: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
}
