import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { InboxIcon } from '@heroicons/react/24/outline'
import { MdOutlineInventory } from 'react-icons/md'
import RuomCard from '../components/RuomCard'
import EmptyState from '../components/EmptyState'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { useInbox } from '../lib/hooks'
import { useFavorites } from '../lib/hooks'
import { useMyRuoms } from '../lib/hooks'
import { useRuomRoles } from '../lib/hooks'
import { supabase } from '../lib/supabase'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export default function DashboardHome() {
  const { profile } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const { items: inboxItems } = useInbox()
  const { favoriteIds, toggleFavorite } = useFavorites()
  const { ruoms } = useMyRuoms()
  const inboxRuomIds = inboxItems.map((i) => i.ruom_id).filter(Boolean)
  const { canEdit: canEditInboxRuom } = useRuomRoles(inboxRuomIds)
  const [senderNames, setSenderNames] = useState({})

  useEffect(() => {
    const ids = [...new Set(inboxItems.map((i) => i.sender_id).filter(Boolean))]
    if (ids.length === 0) return
    supabase
      .from('profiles')
      .select('id, full_name, username')
      .in('id', ids)
      .then(({ data }) => {
        const map = {}
        ;(data || []).forEach((p) => { map[p.id] = p.full_name || `@${p.username}` })
        setSenderNames(map)
      })
  }, [inboxItems])


  const displayName = profile?.full_name || (profile?.username ? `@${profile.username}` : '')
  const greetingName = displayName || 'there'

  const sevenDaysAgo = (() => {
    const d = new Date()
    d.setDate(d.getDate() - 7)
    return d.getTime()
  })()

  const recentCreated = ruoms
    .filter((r) => r.created_at && new Date(r.created_at).getTime() >= sevenDaysAgo)
    .slice(0, 3)

  const recentInbox = inboxItems
    .filter((i) => i.created_at && new Date(i.created_at).getTime() >= sevenDaysAgo)
    .slice(0, 3)

  return (
    <>
      <header className="dashboard-header" style={styles.header}>
        <h1 style={styles.greetingText}>{getGreeting()}, {greetingName}</h1>
      </header>

      <div className="dashboard-actions" style={styles.actions}>
        <button type="button" className="dashboard-btn-primary" style={styles.btnPrimary} onClick={() => navigate('/dashboard/ruoms/new')}>
          <Plus size={20} />
          New Ruom
        </button>
      </div>

      <hr className="dashboard-divider" style={styles.divider} />

      <section className="dashboard-section" style={styles.section}>
        <h2 style={styles.sectionTitle}>
          <MdOutlineInventory style={styles.sectionIcon} />
          Recently created <span style={styles.dateHint}>(last 7 days)</span>
        </h2>
        <div className={recentCreated.length > 0 ? 'dashboard-card-row' : ''} style={recentCreated.length === 0 ? styles.emptySection : styles.cardRow}>
          {recentCreated.length === 0 ? (
            <EmptyState type="ruoms" title="No Ruoms yet" subtitle="Create your first Ruom to share files and spaces with others." action={<button type="button" className="dashboard-btn-primary" style={styles.emptyBtn} onClick={() => navigate('/dashboard/ruoms/new')}>New Ruom</button>} />
          ) : (
            recentCreated.map((ruom) => (
              <RuomCard
                key={ruom.id}
                title={ruom.title || 'Ruom'}
                creator="You"
                showMenuOnHover
                linkToEdit
                wide
                isFavorite={favoriteIds.has(ruom.id)}
                onAddToFavorites={async () => {
                  const added = await toggleFavorite(ruom.id)
                  showToast(added ? 'Added to favorites' : 'Removed from favorites')
                }}
                ruomId={ruom.id}
                slug={ruom.slug}
                coverGradient={ruom.cover_gradient ?? undefined}
              />
            ))
          )}
        </div>
      </section>

      <hr className="dashboard-divider" style={styles.divider} />

      <section className="dashboard-section" style={styles.section}>
        <h2 style={styles.sectionTitle}>
          <InboxIcon style={{ ...styles.sectionIcon, color: 'var(--dash-text)' }} />
          Recently received <span style={styles.dateHint}>(last 7 days)</span>
        </h2>
        <div className={recentInbox.length > 0 ? 'dashboard-card-row' : ''} style={recentInbox.length === 0 ? styles.emptySection : styles.cardRow}>
          {recentInbox.length === 0 ? (
            <EmptyState
              type="inbox"
              title="No Ruoms yet"
              subtitle="Ruoms shared with you will appear here."
              action={
                <>
                  <button type="button" className="dashboard-btn-primary" style={styles.emptyBtn} onClick={() => navigate('/dashboard/inbox')}>View inbox</button>
                  <button type="button" className="dashboard-btn-primary" style={styles.emptyBtn} onClick={() => navigate('/dashboard/ruoms/new')}>New Ruom</button>
                </>
              }
            />
          ) : (
            recentInbox.map((item) => (
              <RuomCard
                key={item.id}
                title={item.ruoms?.title || 'Ruom'}
                creator={senderNames[item.sender_id] || 'Unknown'}
                showMenuOnHover
                linkToEdit={canEditInboxRuom(item.ruom_id)}
                wide
                isFavorite={favoriteIds.has(item.ruom_id)}
                onAddToFavorites={async () => {
                  const added = await toggleFavorite(item.ruom_id)
                  showToast(added ? 'Added to favorites' : 'Removed from favorites')
                }}
                ruomId={item.ruom_id}
                slug={item.ruoms?.slug}
                coverGradient={item.ruoms?.cover_gradient ?? undefined}
              />
            ))
          )}
        </div>
      </section>
    </>
  )
}

const styles = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
  },
  greetingText: {
    fontSize: '2.25rem',
    fontWeight: 700,
    margin: 0,
    color: 'var(--dash-text)',
  },
  actions: {
    display: 'flex',
    gap: '0.75rem',
    marginBottom: '1.5rem',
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
    transition: 'background-color 0.2s, transform 0.1s',
  },
  divider: {
    border: 'none',
    borderTop: '1px solid var(--dash-border)',
    margin: '1.5rem 0',
  },
  section: {
    marginBottom: '1.5rem',
  },
  sectionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.95rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    margin: 0,
    marginBottom: '1rem',
  },
  sectionIcon: {
    width: 20,
    height: 20,
    color: 'var(--dash-text)',
  },
  dateHint: {
    fontWeight: 400,
    color: 'var(--dash-text-muted)',
    fontSize: '0.85em',
  },
  cardRow: {
    display: 'flex',
    gap: '1rem',
    flexWrap: 'nowrap',
    overflowX: 'auto',
    paddingBottom: '0.5rem',
  },
  emptySection: {
    width: '100%',
    minHeight: 120,
  },
  empty: {
    color: 'var(--dash-text-muted)',
    fontSize: '0.95rem',
  },
  emptyBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1.5rem',
    minWidth: 160,
    textAlign: 'center',
  },
}
