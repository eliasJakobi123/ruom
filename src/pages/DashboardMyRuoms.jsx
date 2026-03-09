import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import DashboardLoadingState from '../components/DashboardLoadingState'
import { Plus, Search, X } from 'lucide-react'
import RuomCard from '../components/RuomCard'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useMyRuoms } from '../lib/hooks'
import { useFavorites } from '../lib/hooks'
import { deleteRuom } from '../lib/ruomService'
import AnalyticsModal from '../components/AnalyticsModal'

export default function DashboardMyRuoms() {
  const { showToast } = useToast()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme } = useTheme()
  const { ruoms, loading, refresh } = useMyRuoms()
  const { toggleFavorite, favoriteIds } = useFavorites()
  const [analyticsFor, setAnalyticsFor] = useState(null)
  const [deleteConfirmRuom, setDeleteConfirmRuom] = useState(null)
  const [deleteModalClosing, setDeleteModalClosing] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchInputRef = useRef(null)

  useEffect(() => {
    if (searchOpen && searchInputRef.current) searchInputRef.current.focus()
  }, [searchOpen])

  const handleCloseDeleteModal = useCallback((doDelete) => {
    if (deleteModalClosing) return
    const ruom = deleteConfirmRuom
    setDeleteModalClosing(true)
    setTimeout(() => {
      setDeleteConfirmRuom(null)
      setDeleteModalClosing(false)
      if (doDelete && user?.id && ruom) {
        deleteRuom(ruom.id, user.id)
          .then(() => { showToast('Ruom deleted', 'success'); refresh() })
          .catch((e) => showToast(e?.message || 'Failed to delete Ruom', 'error'))
      }
    }, 200)
  }, [deleteConfirmRuom, deleteModalClosing, user?.id, showToast, refresh])

  const filteredRuoms = searchQuery.trim()
    ? ruoms.filter((r) => {
        const q = searchQuery.trim().toLowerCase()
        const title = (r.title || '').toLowerCase()
        const slug = (r.slug || '').toLowerCase()
        return title.includes(q) || slug.includes(q)
      })
    : ruoms

  const analyticsItemByRuom = {}
  ruoms.forEach((r) => {
    analyticsItemByRuom[r.id] = {
      id: r.id,
      slug: r.slug,
      name: r.title || 'Ruom',
      openCount: 0,
      avgTimeMinutes: 0,
      openedItems: [],
      visitors: [],
    }
  })

  return (
    <>
      <header className="dashboard-header" style={styles.header}>
        <h1 style={styles.title}>My Ruoms</h1>
      </header>

      <div className="dashboard-actions dashboard-my-ruoms-actions" style={styles.actions}>
        <button type="button" className="dashboard-btn-primary" style={styles.btnPrimary} onClick={() => navigate('/dashboard/ruoms/new')}>
          <Plus size={20} />
          New Ruom
        </button>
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
              placeholder="Search Ruoms"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onBlur={() => { if (!searchQuery.trim()) setSearchOpen(false) }}
              onKeyDown={(e) => { if (e.key === 'Escape') { setSearchOpen(false); e.target.blur() } }}
              className="dashboard-my-ruoms-search-input"
              style={styles.searchInput}
              aria-label="Search Ruoms"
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

      {loading ? (
        <DashboardLoadingState type="ruoms" />
      ) : ruoms.length === 0 ? (
        <EmptyState type="ruoms" title="No Ruoms yet" subtitle="Create your first Ruom to share files and spaces with others." action={<button type="button" className="dashboard-btn-primary" style={styles.emptyBtn} onClick={() => navigate('/dashboard/ruoms/new')}>New Ruom</button>} />
      ) : filteredRuoms.length === 0 ? (
        <p style={styles.empty}>No Ruoms match &quot;{searchQuery}&quot;.</p>
      ) : (
        <div className="dashboard-card-row dashboard-my-ruoms-cards" style={styles.cardRow}>
          {filteredRuoms.map((ruom) => (
            <RuomCard
              key={ruom.id}
              title={ruom.title}
              creator="You"
              showMenuOnHover
              linkToEdit
              isFavorite={favoriteIds.has(ruom.id)}
              onAddToFavorites={async () => {
                const added = await toggleFavorite(ruom.id)
                showToast(added ? 'Added to favorites' : 'Removed from favorites')
              }}
              onSeeAnalytics={() => setAnalyticsFor(analyticsItemByRuom[ruom.id])}
              onDeleteRuom={() => setDeleteConfirmRuom(ruom)}
              slug={ruom.slug}
              ruomId={ruom.id}
              coverGradient={ruom.cover_gradient ?? undefined}
            />
          ))}
        </div>
      )}

      {(deleteConfirmRuom || deleteModalClosing) && createPortal(
        <div
          className={`delete-ruom-modal-overlay dashboard-wrapper ${deleteModalClosing ? 'delete-ruom-modal-out' : ''}`}
          data-theme={theme}
          style={styles.deleteOverlay}
          onClick={() => !deleteModalClosing && handleCloseDeleteModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-ruom-title"
        >
          <div style={styles.deleteModal} onClick={(e) => e.stopPropagation()}>
            <p id="delete-ruom-title" style={styles.deleteText}>Do you really want to delete this Ruom?</p>
            <div style={styles.deleteActions}>
              <button
                type="button"
                className="dashboard-btn-secondary"
                style={styles.deleteBackBtn}
                onClick={() => !deleteModalClosing && handleCloseDeleteModal(false)}
              >
                Back
              </button>
              <button
                type="button"
                style={styles.deleteConfirmBtn}
                onClick={() => !deleteModalClosing && handleCloseDeleteModal(true)}
              >
                Delete
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <AnalyticsModal
        isOpen={!!analyticsFor}
        onClose={() => setAnalyticsFor(null)}
        item={analyticsFor}
      />
    </>
  )
}

const styles = {
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingLeft: '0.75rem', paddingRight: '0.75rem' },
  title: { fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--dash-text)' },
  actions: { display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '2rem', paddingLeft: '0.75rem', paddingRight: '0.75rem', alignItems: 'center' },
  searchWrap: {
    display: 'flex',
    alignItems: 'center',
    position: 'relative',
  },
  searchTrigger: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 40,
    padding: 0,
    border: 'none',
    borderRadius: 8,
    background: 'var(--dash-bg)',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
    flexShrink: 0,
  },
  searchInner: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    /* width/opacity/overflow controlled by CSS so .is-open can expand */
  },
  searchIcon: {
    position: 'absolute',
    left: 12,
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--dash-text-muted)',
    pointerEvents: 'none',
    flexShrink: 0,
  },
  searchInput: {
    width: 220,
    padding: '0.55rem 2rem 0.55rem 2.25rem',
    fontSize: '0.9rem',
    color: 'var(--dash-text)',
    backgroundColor: 'var(--dash-bg)',
    border: 'none',
    borderRadius: 8,
    outline: 'none',
  },
  searchClose: {
    position: 'absolute',
    right: 8,
    top: '50%',
    transform: 'translateY(-50%)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    padding: 0,
    border: 'none',
    borderRadius: 6,
    background: 'transparent',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
  },
  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1.25rem 3rem',
    minWidth: 220,
    backgroundColor: 'var(--dash-accent)',
    color: '#ffffff',
    borderRadius: 10,
    fontWeight: 600,
    fontSize: '1rem',
    cursor: 'pointer',
    border: 'none',
  },
  cardRow: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '2.25rem', flexWrap: 'wrap' },
  empty: { color: 'var(--dash-text-muted)', fontSize: '0.95rem' },
  emptyBtn: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem', minWidth: 160, textAlign: 'center' },
  deleteOverlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 9999,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    padding: 24,
  },
  deleteModal: {
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 16,
    padding: '1.5rem 1.75rem',
    maxWidth: 360,
    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.15)',
  },
  deleteText: {
    margin: '0 0 1.25rem 0',
    fontSize: '1rem',
    color: 'var(--dash-text)',
    lineHeight: 1.5,
  },
  deleteActions: {
    display: 'flex',
    gap: '0.75rem',
    justifyContent: 'flex-end',
  },
  deleteBackBtn: {
    padding: '0.5rem 1rem',
    fontSize: '0.95rem',
    fontWeight: 500,
    borderRadius: 8,
    border: '1px solid var(--dash-border)',
    backgroundColor: 'var(--dash-bg)',
    color: 'var(--dash-text)',
    cursor: 'pointer',
  },
  deleteConfirmBtn: {
    padding: '0.5rem 1rem',
    fontSize: '0.95rem',
    fontWeight: 500,
    borderRadius: 8,
    border: 'none',
    backgroundColor: 'var(--dash-danger, #dc2626)',
    color: '#fff',
    cursor: 'pointer',
  },
}
