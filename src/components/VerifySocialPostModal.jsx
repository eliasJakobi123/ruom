import { useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { verifySocialPost } from '../lib/masteryService'

export default function VerifySocialPostModal({ isOpen, onClose, challenge, onSuccess }) {
  const { theme } = useTheme()
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [verifying, setVerifying] = useState(false)

  const platformName = challenge?.platform === 'x' ? 'X' : 'LinkedIn'
  const placeholder = challenge?.platform === 'x'
    ? 'https://x.com/username/status/123456789'
    : 'https://linkedin.com/feed/update/...'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const trimmed = url.trim()
    if (!trimmed) {
      setError('Please paste your post URL')
      return
    }
    setVerifying(true)
    try {
      await verifySocialPost(trimmed, challenge.id)
      onSuccess?.()
      onClose()
    } catch (err) {
      setError(err.message || "We couldn't verify your post. Make sure ruom.app is in your post.")
    } finally {
      setVerifying(false)
    }
  }

  const handleClose = () => {
    if (!verifying) {
      setUrl('')
      setError('')
      onClose()
    }
  }

  if (!isOpen) return null

  return createPortal(
    <div
      className="create-space-modal-overlay dashboard-wrapper"
      data-theme={theme}
      style={styles.overlay}
      onClick={handleClose}
    >
      <div
        className="create-space-modal"
        style={styles.modal}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" style={styles.closeBtn} onClick={handleClose} aria-label="Close">
          <X size={20} />
        </button>
        <h3 style={styles.title}>Post on {platformName}</h3>
        <p style={styles.desc}>
          Post about Ruom on {platformName} with your Ruom link. Then paste your post URL here to claim your {challenge?.reward}.
        </p>
        <form onSubmit={handleSubmit}>
          {error && <p style={styles.error}>{error}</p>}
          <div style={styles.field}>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={placeholder}
              style={styles.input}
              disabled={verifying}
              autoFocus
            />
          </div>
          <div style={styles.actions}>
            <button type="button" style={styles.cancelBtn} onClick={handleClose} disabled={verifying}>
              Cancel
            </button>
            <button type="submit" className="dashboard-btn-primary" style={styles.submitBtn} disabled={verifying}>
              {verifying ? 'Verifying…' : 'Claim reward'}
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
    boxShadow: '0 24px 64px rgba(0, 0, 0, 0.24), 0 0 0 1px rgba(0, 0, 0, 0.06)',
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
  input: {
    width: '100%',
    padding: '0.65rem 1rem',
    borderRadius: 10,
    border: '1px solid var(--dash-border)',
    backgroundColor: 'var(--dash-bg)',
    fontSize: '0.9rem',
    color: 'var(--dash-text)',
  },
  actions: { display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' },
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
