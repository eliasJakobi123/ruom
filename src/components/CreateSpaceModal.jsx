import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

const BORDER_COLORS = [
  { value: '#000000', label: 'Black' },
  { value: '#3a86ff', label: 'Blue' },
  { value: '#64748b', label: 'Gray' },
  { value: '#22c55e', label: 'Green' },
  { value: '#e11d48', label: 'Red' },
  { value: '#8b5cf6', label: 'Purple' },
]

const CLOSE_DURATION = 200

export default function CreateSpaceModal({ isOpen, onClose, onCreate, editSpaceId = null, editInitial = null, onEdit }) {
  const { theme } = useTheme()
  const [name, setName] = useState('')
  const [borderColor, setBorderColor] = useState('#000000')
  const [isClosing, setIsClosing] = useState(false)

  const isEditMode = !!editSpaceId && !!onEdit

  useEffect(() => {
    if (isOpen) {
      setIsClosing(false)
      if (editInitial) {
        setName(editInitial.name || '')
        setBorderColor(editInitial.borderColor || '#000000')
      } else {
        setName('')
        setBorderColor('#000000')
      }
    }
  }, [isOpen, editInitial?.name, editInitial?.borderColor])

  const handleClose = () => {
    if (isClosing) return
    setIsClosing(true)
    setName('')
    setBorderColor('#000000')
    setTimeout(() => onClose(), CLOSE_DURATION)
  }

  const handleSubmit = () => {
    const payload = { name: name.trim() || (isEditMode ? editInitial?.name : 'Untitled'), borderColor }
    if (isEditMode) {
      onEdit(editSpaceId, payload)
    } else {
      onCreate(payload)
    }
    setName('')
    setBorderColor('#000000')
    setIsClosing(true)
    setTimeout(() => onClose(), CLOSE_DURATION)
  }

  if (!isOpen && !isClosing) return null

  return createPortal(
    <div
      className={`create-space-modal-overlay dashboard-wrapper ${isClosing ? 'modal-overlay-out' : ''}`}
      data-theme={theme}
      style={styles.overlay}
      onClick={handleClose}
    >
      <div
        className={`create-space-modal ${isClosing ? 'modal-out' : ''}`}
        style={styles.modal}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          style={styles.closeBtn}
          onClick={handleClose}
          aria-label="Close"
        >
          <X size={20} />
        </button>
        <h3 style={styles.title}>{isEditMode ? 'Edit space' : 'Create space'}</h3>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmit()
            if (e.key === 'Escape') handleClose()
          }}
          placeholder="Space name"
          autoFocus
          style={styles.input}
        />
        <div style={styles.colorSection}>
          <label style={styles.colorLabel}>Border color</label>
          <div style={styles.colorSwatches}>
            {BORDER_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                style={{
                  ...styles.swatch,
                  backgroundColor: c.value,
                  ...(borderColor === c.value ? styles.swatchActive : {}),
                }}
                onClick={() => setBorderColor(c.value)}
                title={c.label}
                aria-label={c.label}
              />
            ))}
          </div>
        </div>
        <div style={styles.actions}>
          <button type="button" style={styles.cancelBtn} onClick={() => handleClose()}>
            Cancel
          </button>
          <button type="button" style={styles.createBtn} onClick={handleSubmit}>
            {isEditMode ? 'Save' : 'Create'}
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
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
    maxWidth: 400,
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
  input: {
    width: '100%',
    padding: '0.875rem 1rem',
    marginBottom: '1.25rem',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    fontSize: '1rem',
    color: 'var(--dash-text)',
    backgroundColor: 'var(--dash-bg)',
    outline: 'none',
  },
  colorSection: {
    marginBottom: '1.5rem',
  },
  colorLabel: {
    display: 'block',
    fontSize: '0.875rem',
    fontWeight: 500,
    color: 'var(--dash-text-muted)',
    marginBottom: '0.5rem',
  },
  colorSwatches: {
    display: 'flex',
    gap: 10,
    flexWrap: 'wrap',
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 10,
    border: '3px solid transparent',
    cursor: 'pointer',
    transition: 'transform 0.15s, border-color 0.15s',
  },
  swatchActive: {
    borderColor: 'var(--dash-text)',
    transform: 'scale(1.1)',
  },
  actions: {
    display: 'flex',
    gap: '0.75rem',
    justifyContent: 'flex-end',
  },
  cancelBtn: {
    padding: '0.625rem 1.25rem',
    backgroundColor: 'transparent',
    color: 'var(--dash-text-muted)',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: '0.9rem',
    fontWeight: 500,
  },
  createBtn: {
    padding: '0.625rem 1.25rem',
    backgroundColor: 'var(--dash-text)',
    color: 'var(--dash-card)',
    border: 'none',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: '0.9rem',
    fontWeight: 600,
  },
}
