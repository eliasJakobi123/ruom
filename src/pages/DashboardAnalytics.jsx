import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, ChevronRight, FileText, FolderOpen } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import EmptyState from '../components/EmptyState'
import DashboardLoadingState from '../components/DashboardLoadingState'

function formatViewDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function AnalyticsCard({ item, onRuomClick }) {
  const [expanded, setExpanded] = useState(false)
  const [visitorsExpanded, setVisitorsExpanded] = useState(false)
  const openedItems = item.openedItems || []
  const visitors = item.visitors || []

  return (
    <div style={styles.card}>
      <div style={styles.cardHeader}>
        <span style={styles.cardName}>{item.name}</span>
      </div>
      <div style={styles.stats}>
        <div style={styles.stat}>
          <span style={styles.statValue}>{item.openCount}</span>
          <span style={styles.statLabel}>opens</span>
        </div>
        <div style={styles.stat}>
          <span style={styles.statValue}>{item.avgTimeMinutes} min</span>
          <span style={styles.statLabel}>avg. active time</span>
        </div>
      </div>
      {visitors.length > 0 && (
        <div style={styles.expandSection}>
          <button
            type="button"
            style={styles.expandTrigger}
            onClick={() => setVisitorsExpanded((e) => !e)}
          >
            {visitorsExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
            <span>Visitors ({visitors.length})</span>
          </button>
          <div
            className="expand-wrapper"
            style={{
              maxHeight: visitorsExpanded ? 220 : 0,
              opacity: visitorsExpanded ? 1 : 0,
              overflow: 'hidden',
              transition: 'max-height 0.2s, opacity 0.2s',
            }}
          >
            <ul key={visitorsExpanded ? 'open' : 'closed'} className="expand-enter" style={styles.openedList}>
              {visitors.map((visitor, i) => (
                <li key={i} style={styles.visitorItem}>
                  <span style={styles.visitorName}>{visitor.name}</span>
                  <span style={styles.visitorMeta}>
                    {visitor.dwellMinutes} min · {formatViewDate(visitor.viewedAt)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <div style={styles.expandSection}>
        <button
          type="button"
          style={styles.expandTrigger}
          onClick={() => setExpanded((e) => !e)}
        >
          {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          <span>Opened files & spaces</span>
        </button>
        <div
          className="expand-wrapper"
          style={{
            maxHeight: expanded ? 200 : 0,
            opacity: expanded ? 1 : 0,
            overflow: 'hidden',
            transition: 'max-height 0.2s, opacity 0.2s',
          }}
        >
          <ul key={expanded ? 'open' : 'closed'} className="expand-enter" style={styles.openedList}>
            {openedItems.map((f, i) => (
              <li key={i} style={styles.openedItem}>
                {f.type === 'file' ? (
                  <FileText size={16} style={{ color: 'var(--dash-text-muted)', flexShrink: 0 }} />
                ) : (
                  <FolderOpen size={16} style={{ color: 'var(--dash-text-muted)', flexShrink: 0 }} />
                )}
                <span>{f.name}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {item.slug && (
        <button
          type="button"
          style={styles.viewBtn}
          onClick={() => onRuomClick?.(item.slug)}
        >
          View Ruom
        </button>
      )}
    </div>
  )
}

export default function DashboardAnalytics() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [analytics, setAnalytics] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setAnalytics([])
      setLoading(false)
      return
    }
    let cancelled = false
    let channel = null

    async function load(isRefetch = false) {
      if (!isRefetch) setLoading(true)
      const { data: ruoms } = await supabase
        .from('ruoms')
        .select('id, slug, title')
        .eq('owner_id', user.id)

      if (cancelled || !ruoms?.length) {
        if (!ruoms?.length) setAnalytics([])
        setLoading(false)
        return
      }

      const ruomIds = ruoms.map((r) => r.id)
      const { data: views } = await supabase
        .from('ruom_views')
        .select('id, ruom_id, viewer_id, visitor_name, space_id, file_id, viewed_at, left_at, active_seconds')
        .in('ruom_id', ruomIds)

      if (cancelled) return

      const { data: spaces } = await supabase
        .from('ruom_spaces')
        .select('id, name, ruom_id')
        .in('ruom_id', ruomIds)

      const { data: files } = await supabase
        .from('ruom_files')
        .select('id, file_name, ruom_id, space_id')
        .in('ruom_id', ruomIds)

      const spaceMap = {}
      ;(spaces || []).forEach((s) => { spaceMap[s.id] = s })
      const fileMap = {}
      ;(files || []).forEach((f) => { fileMap[f.id] = f })

      const viewerIds = [...new Set((views || []).map((v) => v.viewer_id).filter(Boolean))]
      let profileMap = {}
      if (viewerIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name, username')
          .in('id', viewerIds)
        ;(profiles || []).forEach((p) => {
          profileMap[p.id] = p.full_name?.trim() || (p.username ? `@${p.username}` : 'User')
        })
      }

      const byRuom = {}
      ;(views || []).forEach((v) => {
        if (!byRuom[v.ruom_id]) byRuom[v.ruom_id] = []
        byRuom[v.ruom_id].push(v)
      })

      const now = new Date()
      const dwellMinutesForView = (v) => {
        if (v.active_seconds != null && v.active_seconds > 0) return Math.round(v.active_seconds / 60)
        const end = v.left_at ? new Date(v.left_at) : now
        const start = new Date(v.viewed_at)
        return Math.round((end - start) / (60 * 1000))
      }
      const items = ruoms.map((r) => {
        const vlist = byRuom[r.id] || []
        const openCount = vlist.length
        const withDwell = vlist.filter((v) => v.left_at || v.viewed_at)
        const totalMinutes = withDwell.reduce((acc, v) => acc + dwellMinutesForView(v), 0)
        const avgTimeMinutes = withDwell.length > 0 ? Math.round(totalMinutes / withDwell.length) : 0
        const seenSpaces = new Set()
        const seenFiles = new Set()
        vlist.forEach((v) => {
          if (v.space_id && spaceMap[v.space_id]) seenSpaces.add(spaceMap[v.space_id].name)
          if (v.file_id && fileMap[v.file_id]) seenFiles.add(fileMap[v.file_id].file_name)
        })
        const openedItems = [
          ...[...seenSpaces].map((n) => ({ type: 'space', name: n })),
          ...[...seenFiles].map((n) => ({ type: 'file', name: n })),
        ].slice(0, 8)
        const visitors = vlist.map((v) => {
          const minutes = dwellMinutesForView(v)
          const name = v.visitor_name || (v.viewer_id ? profileMap[v.viewer_id] : null) || 'Guest'
          return { name, viewedAt: v.viewed_at, dwellMinutes: minutes }
        }).slice(0, 20)
        return {
          id: r.id,
          slug: r.slug,
          name: r.title || 'Untitled Ruom',
          openCount,
          avgTimeMinutes,
          openedItems,
          visitors,
        }
      })

      if (!cancelled) setAnalytics(items.sort((a, b) => b.openCount - a.openCount))
      setLoading(false)
    }

    load().then(() => {
      if (cancelled) return
      channel = supabase
        .channel('analytics-ruom-views')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'ruom_views' }, () => {
          load(true)
        })
        .subscribe()
    })

    return () => {
      cancelled = true
      if (channel) supabase.removeChannel(channel)
    }
  }, [user?.id])

  if (loading) {
    return (
      <>
        <header className="dashboard-header" style={styles.header}>
          <h1 style={styles.title}>Analytics</h1>
        </header>
        <DashboardLoadingState type="analytics" />
      </>
    )
  }

  if (analytics.length === 0) {
    return (
      <>
        <header className="dashboard-header" style={styles.header}>
          <h1 style={styles.title}>Analytics</h1>
        </header>
        <EmptyState
          type="ruoms"
          title="No analytics yet"
          subtitle="Views of your Ruoms will appear here once people start opening them."
          action={<button type="button" className="dashboard-btn-primary" style={styles.emptyBtn} onClick={() => navigate('/dashboard/ruoms/new')}>Create Ruom</button>}
        />
      </>
    )
  }

  return (
    <>
      <header className="dashboard-header" style={styles.header}>
        <h1 style={styles.title}>Analytics</h1>
      </header>

      <div style={styles.scrollArea}>
        <div className="dashboard-card-grid" style={styles.grid}>
          {analytics.map((item) => (
            <AnalyticsCard
              key={item.id}
              item={item}
              onRuomClick={(slug) => navigate(`/r/${slug}`)}
            />
          ))}
        </div>
      </div>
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
  title: {
    fontSize: '1.5rem',
    fontWeight: 700,
    margin: 0,
    color: 'var(--dash-text)',
  },
  scrollArea: {
    overflowY: 'auto',
    maxHeight: 'calc(100vh - 220px)',
    paddingBottom: '1rem',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '1rem',
  },
  card: {
    minHeight: 220,
    padding: '1.5rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 16,
  },
  cardHeader: {
    marginBottom: '1rem',
  },
  cardName: {
    fontSize: '1.1rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
  },
  stats: {
    display: 'flex',
    gap: '1.5rem',
    marginBottom: '1rem',
  },
  stat: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem',
  },
  statValue: {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: 'var(--dash-text)',
  },
  statLabel: {
    fontSize: '0.8rem',
    color: 'var(--dash-text-muted)',
  },
  expandSection: {
    borderTop: '1px solid var(--dash-border)',
    paddingTop: '0.75rem',
    marginBottom: '0.75rem',
  },
  expandTrigger: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.35rem 0',
    border: 'none',
    background: 'none',
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--dash-text)',
    cursor: 'pointer',
    textAlign: 'left',
  },
  openedList: {
    margin: '0.5rem 0 0',
    paddingLeft: '1.5rem',
    listStyle: 'none',
  },
  openedItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.9rem',
    color: 'var(--dash-text-muted)',
    padding: '0.35rem 0',
  },
  visitorItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.15rem',
    padding: '0.4rem 0',
    borderBottom: '1px solid var(--dash-border)',
  },
  visitorName: { fontSize: '0.9rem', fontWeight: 500, color: 'var(--dash-text)' },
  visitorMeta: { fontSize: '0.8rem', color: 'var(--dash-text-muted)' },
  viewBtn: {
    padding: '0.5rem 1rem',
    fontSize: '0.85rem',
    fontWeight: 500,
    color: 'var(--dash-accent)',
    backgroundColor: 'transparent',
    border: '1px solid var(--dash-accent)',
    borderRadius: 8,
    cursor: 'pointer',
  },
  empty: { color: 'var(--dash-text-muted)', fontSize: '0.95rem' },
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
