import { getGradientCss } from '../lib/ruomCoverGradients'

/**
 * Compact Ruom preview for use case pages – miniature version that fits in width.
 * No interactivity; cover, hero, creator and space cards only.
 */
export default function RuomMockPreview({ ruomMock }) {
  if (!ruomMock) return null
  const coverCss = ruomMock.coverGradientId ? getGradientCss(ruomMock.coverGradientId) : null

  return (
    <div className="ruom-mock-preview" data-theme="light" style={styles.wrapper}>
      <div style={styles.viewLayout}>
        <main style={styles.viewMain}>
          <div style={styles.page}>
            {coverCss && (
              <div style={styles.coverSection}>
                <div
                  style={{
                    ...styles.coverBar,
                    background: coverCss,
                  }}
                  aria-hidden
                />
              </div>
            )}
            <div style={styles.hero}>
              <h1 className="new-ruom-hero-title" style={styles.title}>
                {ruomMock.title || 'Ruom'}
              </h1>
              {ruomMock.message && (
                <p className="new-ruom-hero-message" style={styles.message}>
                  {ruomMock.message}
                </p>
              )}
              <div style={styles.creatorRow}>
                <span style={styles.creator}>Created by</span>
                <span style={styles.creatorAvatarPlaceholder}>
                  {(ruomMock.creatorName || '?').charAt(0).toUpperCase()}
                </span>
                <span style={styles.creatorName}>{ruomMock.creatorName || 'Creator'}</span>
              </div>
            </div>
            {ruomMock.spaces?.length > 0 && (
              <div style={styles.overviewContainer}>
                <div style={styles.cardRow}>
                  {ruomMock.spaces.map((space, i) => (
                    <div key={i} style={styles.spaceCard}>
                      <div
                        style={{
                          ...styles.spaceColorBar,
                          backgroundColor: space.borderColor || '#000',
                        }}
                        aria-hidden
                      />
                      <span style={styles.spaceTitle}>{space.name}</span>
                      <span style={styles.spaceCount}>
                        {space.fileCount} {space.fileCount === 1 ? 'file' : 'files'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

/* Kompaktes Miniatur-Mock – passt in Breite, geringe Höhe */
const styles = {
  wrapper: {
    backgroundColor: 'var(--dash-bg)',
    borderRadius: 10,
    overflow: 'hidden',
    border: '1px solid var(--dash-border)',
    boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
  },
  viewLayout: {
    display: 'flex',
    flexDirection: 'row',
    flex: 1,
  },
  viewMain: {
    flex: 1,
    minWidth: 0,
  },
  page: {
    margin: '0 auto',
    padding: '20px 22px 22px',
    maxWidth: '100%',
  },
  coverSection: { marginBottom: '0.95rem' },
  coverBar: {
    width: '100%',
    height: 108,
    borderRadius: 8,
    flexShrink: 0,
  },
  hero: { marginBottom: '0.95rem' },
  title: {
    fontSize: '0.82rem',
    fontWeight: 700,
    color: 'var(--dash-text)',
    marginBottom: '0.2rem',
    lineHeight: 1.2,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  message: {
    fontSize: '0.65rem',
    color: 'var(--dash-text-muted)',
    lineHeight: 1.3,
    marginBottom: '0.6rem',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
  },
  creatorRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.3rem',
  },
  creator: {
    fontSize: '0.6rem',
    color: 'var(--dash-text-muted)',
    opacity: 0.9,
  },
  creatorAvatarPlaceholder: {
    width: 13,
    height: 13,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    fontSize: '0.55rem',
    fontWeight: 600,
  },
  creatorName: { fontSize: '0.6rem', fontWeight: 500, color: 'var(--dash-text)' },
  overviewContainer: {
    borderRadius: 8,
    padding: '0.8rem 0 0',
  },
  cardRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '0.8rem',
  },
  spaceCard: {
    position: 'relative',
    minHeight: 80,
    padding: '0.65rem 0.75rem',
    paddingBottom: '1rem',
    backgroundColor: 'var(--dash-card)',
    borderRadius: 8,
    border: '1px solid var(--dash-border)',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  spaceColorBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  spaceTitle: {
    fontSize: '0.6rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    display: 'block',
    marginBottom: '0.1rem',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  spaceCount: {
    position: 'absolute',
    bottom: '0.8rem',
    left: '0.9rem',
    fontSize: '0.55rem',
    color: 'var(--dash-text-muted)',
  },
}
