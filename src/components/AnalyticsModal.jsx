import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, FileText, FolderOpen, BarChart3 } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { supabase } from '../lib/supabase'

function formatViewDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function AnalyticsModal({ isOpen, onClose, item }) {
  const { theme } = useTheme()
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!isOpen || !item?.id) {
      setData(item ?? null)
      return
    }
    let mounted = true
    let channel = null

    async function load() {
      const ruomId = item.id
      const { data: views } = await supabase
        .from('ruom_views')
        .select('viewer_id, visitor_name, space_id, file_id, viewed_space_ids, viewed_file_ids, viewed_at, left_at, active_seconds')
        .eq('ruom_id', ruomId)
      if (!mounted) return
      const { data: spaces } = await supabase.from('ruom_spaces').select('id, name').eq('ruom_id', ruomId)
      const { data: files } = await supabase.from('ruom_files').select('id, file_name, space_id').eq('ruom_id', ruomId)
      const spaceMap = Object.fromEntries((spaces || []).map((s) => [s.id, s]))
      const fileMap = Object.fromEntries((files || []).map((f) => [f.id, f]))
      const viewerIds = [...new Set((views || []).map((v) => v.viewer_id).filter(Boolean))]
      let profileMap = {}
      if (viewerIds.length > 0) {
        const { data: profiles } = await supabase.from('profiles').select('id, full_name, username').in('id', viewerIds)
        ;(profiles || []).forEach((p) => {
          profileMap[p.id] = p.full_name?.trim() || (p.username ? `@${p.username}` : 'User')
        })
      }
      const now = new Date()
      const dwellMinutesForView = (v) => {
        if (v.active_seconds != null && v.active_seconds > 0) return Math.round(v.active_seconds / 60)
        const end = v.left_at ? new Date(v.left_at) : now
        const start = new Date(v.viewed_at)
        return Math.round((end - start) / (60 * 1000))
      }
      const vlist = views || []
      const withDwell = vlist.filter((v) => v.left_at || v.viewed_at)
      const totalMinutes = withDwell.reduce((acc, v) => acc + dwellMinutesForView(v), 0)
      const avgTimeMinutes = withDwell.length > 0 ? Math.round(totalMinutes / withDwell.length) : 0
      const seenSpaces = new Set()
      const seenFiles = new Set()
      vlist.forEach((v) => {
        if (v.space_id && spaceMap[v.space_id]) seenSpaces.add(spaceMap[v.space_id].name)
        if (v.file_id && fileMap[v.file_id]) seenFiles.add(fileMap[v.file_id].file_name)
        ;(v.viewed_space_ids || []).forEach((sid) => { if (spaceMap[sid]) seenSpaces.add(spaceMap[sid].name) })
        ;(v.viewed_file_ids || []).forEach((fid) => { if (fileMap[fid]) seenFiles.add(fileMap[fid].file_name) })
      })
      const openedItems = [
        ...[...seenSpaces].map((n) => ({ type: 'space', name: n })),
        ...[...seenFiles].map((n) => ({ type: 'file', name: n })),
      ]
      const visitors = vlist.map((v) => {
        const minutes = dwellMinutesForView(v)
        const name = v.visitor_name || (v.viewer_id ? profileMap[v.viewer_id] : null) || 'Guest'
        return { name, viewedAt: v.viewed_at, dwellMinutes: minutes }
      }).slice(0, 20)
      if (mounted) {
        setData({
          ...item,
          openCount: vlist.length,
          avgTimeMinutes,
          openedItems,
          visitors,
        })
      }
    }

    load().then(() => {
      if (!mounted) return
      channel = supabase
        .channel(`analytics-modal-ruom-${item.id}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'ruom_views', filter: `ruom_id=eq.${item.id}` }, load)
        .subscribe()
    })

    return () => {
      mounted = false
      if (channel) supabase.removeChannel(channel)
    }
  }, [isOpen, item?.id])

  if (!isOpen || !item) return null
  const d = data || item

  return createPortal(
    <div
      className="create-space-modal-overlay dashboard-wrapper analytics-modal-overlay"
      data-theme={theme}
      style={styles.overlay}
      onClick={onClose}
    >
      <div
        className="create-space-modal analytics-modal"
        style={styles.modal}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          style={styles.closeBtn}
          onClick={onClose}
          aria-label="Close"
        >
          <X size={20} />
        </button>
        <div style={styles.headerRow}>
          <BarChart3 size={18} style={{ color: 'var(--dash-text)' }} />
          <h3 style={styles.title}>Analytics</h3>
        </div>
        <p style={styles.subtitle}>{d.name}</p>

        <div style={styles.statsRow}>
          <div style={styles.stat}>
            <span style={styles.statValue}>{d.openCount}</span>
            <span style={styles.statLabel}>opens</span>
          </div>
          <div style={styles.stat}>
            <span style={styles.statValue}>{d.avgTimeMinutes} min</span>
            <span style={styles.statLabel}>avg. active time</span>
          </div>
        </div>

        {(d.visitors?.length ?? 0) > 0 && (
          <div style={styles.section}>
            <span style={styles.sectionLabel}>Visitors</span>
            <ul style={styles.list}>
              {d.visitors.map((v, i) => (
                <li key={i} style={styles.visitorListItem}>
                  <span style={styles.visitorName}>{v.name}</span>
                  <span style={styles.visitorMeta}>{v.dwellMinutes} min · {formatViewDate(v.viewedAt)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div style={styles.section}>
          <span style={styles.sectionLabel}>Opened files & spaces</span>
          <ul style={styles.list}>
            {(d.openedItems || []).map((f, i) => (
              <li key={i} style={styles.listItem}>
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
    zIndex: 1000,
    padding: 24,
  },
  modal: {
    position: 'relative',
    width: '100%',
    maxWidth: 420,
    maxHeight: '90vh',
    overflowY: 'auto',
    padding: '1.75rem 2rem 2rem',
    backgroundColor: 'var(--dash-card)',
    borderRadius: 18,
    boxShadow: '0 32px 64px rgba(0, 0, 0, 0.14), 0 0 0 1px rgba(0, 0, 0, 0.04)',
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
    borderRadius: 10,
  },
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.25rem',
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    margin: 0,
  },
  subtitle: {
    fontSize: '0.95rem',
    color: 'var(--dash-text-muted)',
    margin: '0 0 1.25rem 0',
  },
  statsRow: {
    display: 'flex',
    gap: '1.5rem',
    marginBottom: '1.25rem',
  },
  stat: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.15rem',
  },
  statValue: {
    fontSize: '1.3rem',
    fontWeight: 700,
    color: 'var(--dash-text)',
  },
  statLabel: {
    fontSize: '0.8rem',
    color: 'var(--dash-text-muted)',
  },
  section: {
    marginTop: '0.5rem',
  },
  sectionLabel: {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    marginBottom: '0.5rem',
    display: 'block',
  },
  list: {
    margin: 0,
    padding: 0,
    listStyle: 'none',
  },
  listItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.9rem',
    color: 'var(--dash-text-muted)',
    padding: '0.35rem 0',
  },
  visitorListItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.15rem',
    padding: '0.35rem 0',
    borderBottom: '1px solid var(--dash-border)',
  },
  visitorName: { fontSize: '0.9rem', fontWeight: 500, color: 'var(--dash-text)' },
  visitorMeta: { fontSize: '0.8rem', color: 'var(--dash-text-muted)' },
  menuItemIconWrap: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
}

