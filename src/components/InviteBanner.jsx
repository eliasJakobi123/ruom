import { useState } from 'react'
import { Link2 } from 'lucide-react'

const INVITE_LINK = 'https://ruom.app/invite/abc123'

const COPY = {
  default: <>You and your friend get <strong>1GB free storage</strong> when they sign up</>,
}

export default function InviteBanner({ size = 'default' }) {
  const [copied, setCopied] = useState(null)

  const handleCopy = (value) => {
    navigator.clipboard?.writeText(value).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(null), 2000)
    })
  }

  const isLarge = size === 'large'

  return (
    <div className="invite-banner" style={isLarge ? styles.bannerLarge : styles.banner}>
      <div className="invite-banner-content" style={{ ...(isLarge ? styles.contentLarge : styles.content) }}>
        <span style={isLarge ? styles.textLarge : styles.text}>
          {COPY.default}
        </span>
        <div style={styles.actions}>
          <button type="button" className="dashboard-btn-primary" style={isLarge ? styles.btnLarge : styles.btn} onClick={() => handleCopy(INVITE_LINK)}>
            <Link2 size={isLarge ? 15 : 14} />
            {copied ? 'Copied!' : 'Copy link'}
          </button>
        </div>
      </div>
    </div>
  )
}

const styles = {
  banner: {
    marginBottom: '1rem',
    padding: '0.75rem 1rem',
    backgroundColor: 'var(--dash-accent-hover)',
    border: '1px solid var(--dash-accent)',
    borderRadius: 12,
    width: 'fit-content',
    maxWidth: '100%',
  },
  bannerLarge: {
    marginBottom: '1.5rem',
    padding: '0.85rem 1.1rem',
    backgroundColor: 'var(--dash-accent-hover)',
    border: '1px solid var(--dash-accent)',
    borderRadius: 12,
    width: 'fit-content',
    maxWidth: '100%',
  },
  content: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
  },
  contentLarge: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1.25rem',
  },
  text: {
    fontSize: '0.95rem',
    color: 'var(--dash-text)',
  },
  textLarge: {
    fontSize: '1rem',
    color: 'var(--dash-text)',
  },
  actions: {
    display: 'flex',
    gap: '0.6rem',
  },
  btn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.5rem 1rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
  btnLarge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.5rem 1rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
}
