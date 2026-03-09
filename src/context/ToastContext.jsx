import { createContext, useContext, useState, useCallback, useRef } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useTheme } from './ThemeContext'

const ToastContext = createContext(null)

const TOAST_DURATION_MS = 1500

export function ToastProvider({ children }) {
  const { theme } = useTheme()
  const [toast, setToast] = useState({ message: '', visible: false, type: 'default' })
  const timeoutRef = useRef(null)

  const showToast = useCallback((message, type = 'default') => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setToast({ message, visible: true, type })
    timeoutRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }))
      timeoutRef.current = null
    }, TOAST_DURATION_MS)
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="toast-theme-wrap"
        data-theme={theme}
        style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}
        aria-hidden
      >
        <Toast message={toast.message} visible={toast.visible} type={toast.type} />
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) return { showToast: () => {} }
  return ctx
}

function Toast({ message, visible, type = 'default' }) {
  if (!message) return null
  // All toasts share the same positive visual style with a green check.
  const isSuccess = true
  return (
    <div
      className="toast-message"
      style={{
        ...toastStyles.wrap,
        ...(isSuccess ? toastStyles.success : {}),
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate(-50%, 0)' : 'translate(-50%, -12px)',
        pointerEvents: visible ? 'auto' : 'none',
      }}
      role="status"
      aria-live="polite"
    >
      {isSuccess && (
        <span style={toastStyles.check} aria-hidden="true">
          <CheckCircle2 size={18} />
        </span>
      )}
      {message}
    </div>
  )
}

const toastStyles = {
  wrap: {
    position: 'fixed',
    top: 72,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 9999,
    padding: '0.8rem 1.25rem',
    backgroundColor: 'var(--toast-bg, var(--dash-card))',
    border: '1px solid var(--dash-border)',
    color: 'var(--dash-text)',
    fontSize: '1rem',
    fontWeight: 500,
    borderRadius: 12,
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
    transition: 'opacity 0.3s ease-out, transform 0.3s ease-out',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  success: {
    borderColor: '#22c55e',
    backgroundColor: 'var(--dash-card)',
    color: 'var(--dash-text)',
  },
  check: {
    color: '#22c55e',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
}
