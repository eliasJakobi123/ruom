import { Inbox, Package, Star, FolderPlus } from 'lucide-react'

const ICONS = {
  inbox: Inbox,
  ruoms: Package,
  favorites: Star,
  default: FolderPlus,
}

export default function EmptyState({ type = 'default', title, subtitle, action, icon: IconOverride }) {
  const Icon = IconOverride || ICONS[type] || ICONS.default
  return (
    <div className="empty-state" style={styles.wrapper}>
      <div style={styles.iconWrap}>
        <Icon size={48} style={styles.icon} />
      </div>
      <h3 style={styles.title}>{title}</h3>
      <p style={styles.subtitle}>{subtitle}</p>
      {action && <div style={styles.action}>{action}</div>}
    </div>
  )
}

const styles = {
  wrapper: {
    padding: '3rem 2rem',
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
  icon: {
    color: 'var(--dash-text-muted)',
    opacity: 0.7,
  },
  title: {
    fontSize: '1.15rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    margin: '0 0 0.5rem',
  },
  subtitle: {
    fontSize: '0.95rem',
    color: 'var(--dash-text-muted)',
    margin: 0,
    lineHeight: 1.5,
    maxWidth: 320,
    marginLeft: 'auto',
    marginRight: 'auto',
  },
  action: {
    marginTop: '1.5rem',
    display: 'flex',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: '0.75rem',
  },
}
