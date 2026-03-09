import { useState, useEffect, useRef } from 'react'
import RuomCard from '../components/RuomCard'
import EmptyState from '../components/EmptyState'
import DashboardLoadingState from '../components/DashboardLoadingState'
import { Search, X } from 'lucide-react'
import { useToast } from '../context/ToastContext'
import { useFavorites, useRuomRoles } from '../lib/hooks'
import { supabase } from '../lib/supabase'

export default function DashboardFavorites() {
  const { showToast } = useToast()
  const { favorites, favoriteIds, loading, toggleFavorite } = useFavorites()
  const ruomIds = favorites.map((f) => f.ruom_id).filter(Boolean)
  const { canEdit } = useRuomRoles(ruomIds)
  const [creatorNames, setCreatorNames] = useState({})
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchInputRef = useRef(null)

  useEffect(() => {
    if (searchOpen && searchInputRef.current) searchInputRef.current.focus()
  }, [searchOpen])

  const filteredFavorites = searchQuery.trim()
    ? favorites.filter((f) => {
        const q = searchQuery.trim().toLowerCase()
        const title = (f.ruoms?.title || '').toLowerCase()
        const slug = (f.ruoms?.slug || '').toLowerCase()
        return title.includes(q) || slug.includes(q)
      })
    : favorites

  useEffect(() => {
    const ids = [...new Set(favorites.map((f) => f.ruoms?.owner_id).filter(Boolean))]
    if (ids.length === 0) return
    supabase.from('profiles').select('id, full_name, username').in('id', ids).then(({ data }) => {
      const map = {}
      ;(data || []).forEach((p) => { map[p.id] = p.full_name || `@${p.username}` })
      setCreatorNames(map)
    })
  }, [favorites])

  const handleToggle = async (ruomId) => {
    const added = await toggleFavorite(ruomId)
    showToast(added ? 'Added to favorites' : 'Removed from favorites')
  }

  return (
    <>
      <header className="dashboard-header" style={styles.header}>
        <h1 style={styles.title}>Favorites</h1>
      </header>

      <div className="dashboard-actions dashboard-favorites-actions" style={styles.actions}>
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
              placeholder="Search Favorites"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onBlur={() => { if (!searchQuery.trim()) setSearchOpen(false) }}
              onKeyDown={(e) => { if (e.key === 'Escape') { setSearchOpen(false); e.target.blur() } }}
              className="dashboard-my-ruoms-search-input"
              style={styles.searchInput}
              aria-label="Search Favorites"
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
        <DashboardLoadingState type="favorites" />
      ) : favorites.length === 0 ? (
        <EmptyState type="favorites" title="No favorites yet" subtitle="Add Ruoms to your favorites for quick access." />
      ) : filteredFavorites.length === 0 ? (
        <p style={styles.empty}>No favorites match &quot;{searchQuery}&quot;.</p>
      ) : (
        <div className="dashboard-card-row dashboard-favorites-cards" style={styles.cardRow}>
          {filteredFavorites.map((fav) => (
            <RuomCard
              key={fav.id}
              title={fav.ruoms?.title || 'Ruom'}
              creator={creatorNames[fav.ruoms?.owner_id] || 'Unknown'}
              showStar
              linkToEdit={canEdit(fav.ruom_id)}
              isFavorite={favoriteIds.has(fav.ruom_id)}
              onStarClick={() => handleToggle(fav.ruom_id)}
              slug={fav.ruoms?.slug}
              ruomId={fav.ruom_id}
              coverGradient={fav.ruoms?.cover_gradient ?? undefined}
            />
          ))}
        </div>
      )}
    </>
  )
}

const styles = {
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingLeft: '0.75rem', paddingRight: '0.75rem' },
  title: { fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--dash-text)' },
  actions: { display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '2rem', paddingLeft: '0.75rem', paddingRight: '0.75rem', alignItems: 'center' },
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
  cardRow: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '2.25rem', flexWrap: 'wrap' },
  empty: { color: 'var(--dash-text-muted)', fontSize: '0.95rem' },
}
