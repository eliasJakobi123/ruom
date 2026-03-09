import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { User } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

const CLOSE_DURATION = 200

export default function VisitorNameModal({ isOpen, onClose, onSubmit }) {
  const { theme } = useTheme()
  const [value, setValue] = useState('')
  const [isClosing, setIsClosing] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setValue('')
      setIsClosing(false)
    }
  }, [isOpen])

  const handleClose = () => {
    if (isClosing) return
    setIsClosing(true)
    setTimeout(() => onClose(), CLOSE_DURATION)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const name = value.trim() || 'Guest'
    setIsClosing(true)
    setTimeout(() => {
      onSubmit?.(name)
      onClose()
    }, CLOSE_DURATION)
  }

  if (!isOpen && !isClosing) return null

  return createPortal(
    <div
      className={`create-space-modal-overlay visitor-gate-overlay dashboard-wrapper ${isClosing ? 'modal-overlay-out' : ''}`}
      data-theme={theme}
      style={styles.overlay}
      onClick={handleClose}
    >
      <div
        className={`create-space-modal visitor-gate-modal ${isClosing ? 'modal-out' : ''}`}
        style={styles.modal}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={styles.iconWrap}>
          <User size={28} style={{ color: 'var(--dash-text-muted)' }} />
        </div>
        <h3 style={styles.title}>What’s your name?</h3>
        <p style={styles.hint}>The creator of this Ruom would like to know who’s viewing.</p>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Your name"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            style={styles.input}
            autoFocus
            autoComplete="name"
          />
          <div style={styles.actions}>
            <button type="button" style={styles.cancelBtn} onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" style={styles.submitBtn}>
              Continue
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
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    backdropFilter: 'blur(4px)',
    WebkitBackdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1001,
    padding: 24,
  },
  modal: {
    position: 'relative',
    width: '100%',
    maxWidth: 380,
    padding: '2rem 1.75rem',
    backgroundColor: 'var(--dash-card)',
    borderRadius: 18,
    boxShadow: '0 32px 64px rgba(0, 0, 0, 0.14), 0 0 0 1px rgba(0, 0, 0, 0.04)',
    textAlign: 'center',
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: 'var(--dash-bg)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1.25rem',
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    margin: '0 0 0.5rem 0',
    letterSpacing: '-0.01em',
  },
  hint: {
    fontSize: '0.9rem',
    color: 'var(--dash-text-muted)',
    margin: '0 0 1.5rem 0',
  },
  input: {
    width: '100%',
    padding: '0.875rem 1rem',
    marginBottom: '0.5rem',
    border: '1px solid var(--dash-border)',
    borderRadius: 12,
    fontSize: '1rem',
    color: 'var(--dash-text)',
    backgroundColor: 'var(--dash-bg)',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s',
  },
  actions: {
    display: 'flex',
    gap: '0.75rem',
    marginTop: '1.5rem',
    justifyContent: 'center',
  },
  cancelBtn: {
    padding: '0.75rem 1.25rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    backgroundColor: 'transparent',
    color: 'var(--dash-text-muted)',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    cursor: 'pointer',
  },
  submitBtn: {
    padding: '0.75rem 1.5rem',
    fontSize: '0.9rem',
    fontWeight: 600,
    backgroundColor: 'var(--dash-text)',
    color: 'var(--dash-card)',
    border: 'none',
    borderRadius: 10,
    cursor: 'pointer',
  },
}
