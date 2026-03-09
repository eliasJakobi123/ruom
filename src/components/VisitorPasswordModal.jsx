import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Lock } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

const CLOSE_DURATION = 200

/** Verify via onVerify(input) => Promise<boolean>. Password is never passed as prop or stored in state for comparison. */
export default function VisitorPasswordModal({ isOpen, onClose, onVerify, onSuccess }) {
  const { theme } = useTheme()
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [isClosing, setIsClosing] = useState(false)
  const [verifying, setVerifying] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setValue('')
      setError('')
      setIsClosing(false)
      setVerifying(false)
    }
  }, [isOpen])

  const handleClose = () => {
    if (isClosing) return
    setIsClosing(true)
    setTimeout(() => onClose(), CLOSE_DURATION)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const input = value.trim()
    if (!input) {
      setError('Please enter a password')
      return
    }
    if (!onVerify || typeof onVerify !== 'function') return
    setError('')
    setVerifying(true)
    try {
      const ok = await Promise.resolve(onVerify(input))
      if (ok) {
        setVerifying(false)
        setIsClosing(true)
        setTimeout(() => {
          onSuccess?.()
          onClose()
        }, CLOSE_DURATION)
      } else {
        setError('Wrong password')
      }
    } catch {
      setError('Verification failed')
    } finally {
      setVerifying(false)
    }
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
          <Lock size={28} style={{ color: 'var(--dash-text-muted)' }} />
        </div>
        <h3 style={styles.title}>This Ruom is protected</h3>
        <p style={styles.hint}>Enter the password to open.</p>
        <form onSubmit={handleSubmit}>
          <input
            type="password"
            placeholder="Password"
            value={value}
            onChange={(e) => { setValue(e.target.value); setError('') }}
            style={error ? { ...styles.input, ...styles.inputError } : styles.input}
            autoFocus
            autoComplete="current-password"
          />
          {error && <p style={styles.errorText}>{error}</p>}
          <div style={styles.actions}>
            <button type="button" style={styles.cancelBtn} onClick={handleClose} disabled={verifying}>
              Cancel
            </button>
            <button type="submit" style={styles.submitBtn} disabled={verifying}>
              {verifying ? 'Checking…' : 'Open'}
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
  inputError: {
    borderColor: '#ef4444',
    marginBottom: 0,
  },
  errorText: {
    fontSize: '0.85rem',
    color: '#ef4444',
    margin: '0.5rem 0 1rem 0',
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
