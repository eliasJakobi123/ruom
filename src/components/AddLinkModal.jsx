import { useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Link as LinkIcon } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

function getDomain(url) {
  try {
    const u = new URL(url)
    return u.hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

export default function AddLinkModal({ isOpen, onClose, onAdd }) {
  const { theme } = useTheme()
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    const raw = (url || '').trim()
    if (!raw) {
      setError('Please enter a URL')
      return
    }
    let href = raw
    if (!/^https?:\/\//i.test(href)) href = `https://${href}`
    try {
      new URL(href)
    } catch {
      setError('Invalid URL')
      return
    }
    const label = (title || '').trim() || getDomain(href) || 'Link'
    onAdd?.({ name: label, type: 'link', storage_path: href })
    setUrl('')
    setTitle('')
    onClose?.()
  }

  const handleClose = () => {
    setUrl('')
    setTitle('')
    setError('')
    onClose?.()
  }

  if (!isOpen) return null

  return createPortal(
    <div
      className="create-space-modal-overlay dashboard-wrapper"
      data-theme={theme}
      style={styles.overlay}
      onClick={handleClose}
    >
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button type="button" style={styles.closeBtn} onClick={handleClose} aria-label="Close">
          <X size={20} />
        </button>
        <h3 style={styles.title}>
          <LinkIcon size={22} style={{ verticalAlign: 'middle', marginRight: 8 }} />
          Add a link
        </h3>
        <p style={styles.desc}>Add a link to a website. It will appear as a card in your Ruom.</p>
        <form onSubmit={handleSubmit}>
          {error && <p style={styles.error}>{error}</p>}
          <div style={styles.field}>
            <label style={styles.label}>URL *</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              style={styles.input}
              autoFocus
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Title (optional)</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. My favorite article"
              style={styles.input}
            />
          </div>
          <div style={styles.actions}>
            <button type="button" style={styles.cancelBtn} onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="dashboard-btn-primary" style={styles.submitBtn}>
              Add link
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: 24,
  },
  modal: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: 'var(--dash-card)',
    borderRadius: 16,
    padding: '1.75rem 2rem',
    boxShadow: '0 24px 64px rgba(0, 0, 0, 0.24)',
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: '50%',
    border: 'none',
    backgroundColor: 'transparent',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { margin: '0 0 0.5rem 0', fontSize: '1.25rem', fontWeight: 600, color: 'var(--dash-text)' },
  desc: { margin: '0 0 1.25rem 0', fontSize: '0.9rem', color: 'var(--dash-text-muted)', lineHeight: 1.5 },
  error: { color: '#dc2626', fontSize: '0.85rem', marginBottom: '0.5rem' },
  field: { marginBottom: '1rem' },
  label: { display: 'block', fontSize: '0.85rem', fontWeight: 500, color: 'var(--dash-text)', marginBottom: 4 },
  input: {
    width: '100%',
    padding: '0.65rem 1rem',
    borderRadius: 10,
    border: '1px solid var(--dash-border)',
    backgroundColor: 'var(--dash-bg)',
    fontSize: '0.9rem',
    color: 'var(--dash-text)',
  },
  actions: { display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem' },
  cancelBtn: {
    padding: '0.55rem 1rem',
    borderRadius: 8,
    border: '1px solid var(--dash-border)',
    backgroundColor: 'transparent',
    fontSize: '0.9rem',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
  },
  submitBtn: { padding: '0.55rem 1.25rem', borderRadius: 8, fontSize: '0.9rem', fontWeight: 600 },
}
