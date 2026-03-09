import { Star, Package, Inbox, BarChart3, Target, UserPlus, Bell } from 'lucide-react'

const ICONS = {
  favorites: Star,
  ruoms: Package,
  inbox: Inbox,
  analytics: BarChart3,
  mastery: Target,
  contacts: UserPlus,
  notifications: Bell,
}

const LABELS = {
  favorites: 'Loading favorites…',
  ruoms: 'Loading your Ruoms…',
  inbox: 'Loading inbox…',
  analytics: 'Loading analytics…',
  mastery: 'Loading challenges…',
  contacts: 'Loading contacts…',
  notifications: 'Loading notifications…',
}

export default function DashboardLoadingState({ type = 'ruoms', compact = false }) {
  const Icon = ICONS[type] || ICONS.ruoms
  const label = LABELS[type] || LABELS.ruoms

  const s = compact ? compactStyles : styles

  return (
    <div className="dashboard-loading-state" style={s.wrapper}>
      <div style={s.iconWrap}>
        <div style={s.spinnerWrap}>
          <div className="ruom-loading-spinner" style={s.spinner} />
          <Icon size={compact ? 20 : 24} style={s.icon} />
        </div>
      </div>
      <p style={s.text}>{label}</p>
      {!compact && <p style={s.sub}>Just a moment…</p>}
    </div>
  )
}

const styles = {
  wrapper: {
    padding: '3rem 2rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    animation: 'pageFadeIn 0.5s ease-out forwards',
  },
  iconWrap: {
    width: 88,
    height: 88,
    margin: '0 auto 1.5rem',
    borderRadius: 20,
    backgroundColor: 'var(--dash-bg)',
    border: '1px solid var(--dash-border)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinnerWrap: {
    position: 'relative',
    width: 56,
    height: 56,
  },
  spinner: {
    position: 'absolute',
    inset: 0,
    border: '3px solid var(--dash-border)',
    borderTopColor: 'var(--dash-accent)',
    borderRadius: '50%',
    animation: 'ruomSpin 0.8s linear infinite',
  },
  icon: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    color: 'var(--dash-text-muted)',
    opacity: 0.85,
  },
  text: {
    fontSize: '1.05rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    margin: 0,
    marginBottom: 4,
  },
  sub: {
    fontSize: '0.9rem',
    color: 'var(--dash-text-muted)',
    margin: 0,
  },
}

const compactStyles = {
  wrapper: {
    padding: '1.5rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    animation: 'pageFadeIn 0.4s ease-out forwards',
  },
  iconWrap: {
    width: 64,
    height: 64,
    margin: '0 auto 1rem',
    borderRadius: 16,
    backgroundColor: 'var(--dash-bg)',
    border: '1px solid var(--dash-border)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinnerWrap: {
    position: 'relative',
    width: 44,
    height: 44,
  },
  spinner: {
    position: 'absolute',
    inset: 0,
    border: '2px solid var(--dash-border)',
    borderTopColor: 'var(--dash-accent)',
    borderRadius: '50%',
    animation: 'ruomSpin 0.8s linear infinite',
  },
  icon: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    color: 'var(--dash-text-muted)',
    opacity: 0.85,
  },
  text: {
    fontSize: '0.9rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    margin: 0,
  },
}
