import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MoreHorizontal, Star, BarChart3, Trash2 } from 'lucide-react'
import { getGradientCss } from '../lib/ruomCoverGradients'

const CARD_WIDTH = 340
const CARD_WIDTH_WIDE = 400

export default function RuomCard({
  title = 'Ruom',
  subtitle,
  creator,
  showMenuOnHover = false,
  onAddToFavorites,
  onSeeAnalytics,
  showStar = false,
  isFavorite = false,
  onStarClick,
  variant = 'default', // 'default' | 'analytics'
  slug,
  ruomId,
  linkToEdit = false, // true = link to edit page, false = link to view page
  wide = false, // wider cards (e.g. on dashboard home)
  onDeleteRuom,
  coverGradient = null, // id of cover gradient → bottom bar uses that color; else gray
}) {
  const [hover, setHover] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [addToFavAnim, setAddToFavAnim] = useState(false)

  const isAnalytics = variant === 'analytics'
  const hasFavoritesAction = !!onAddToFavorites
  const hasAnalyticsAction = !!onSeeAnalytics
  const hasDeleteAction = !!onDeleteRuom
  const showMenu = ((showMenuOnHover && hover) || menuOpen) && (hasFavoritesAction || hasAnalyticsAction || hasDeleteAction)

  const width = wide ? CARD_WIDTH_WIDE : CARD_WIDTH
  const cardStyle = {
    ...styles.card,
    flex: `0 0 ${width}px`,
    minWidth: width,
    maxWidth: width,
    ...(isAnalytics ? styles.cardAnalytics : {}),
  }
  const cardClassName = 'ruom-card-hover'

  const barStyle = { ...styles.cardBar, ...(getGradientCss(coverGradient) ? { background: getGradientCss(coverGradient) } : {}) }
  const cardContent = (
    <>
      <div style={{ ...barStyle, ...styles.cardBarTop }} aria-hidden />
      {showMenu ? (
        <div style={styles.menuWrap}>
          <button
            type="button"
            style={styles.menuTrigger}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setMenuOpen((v) => !v)
            }}
            aria-label="More options"
          >
            <MoreHorizontal size={20} />
          </button>
          {menuOpen && (
            <div className="dropdown-enter" style={styles.menuDropdown}>
              {hasFavoritesAction && (
                <button
                  type="button"
                  className={`ruom-card-dropdown-item${addToFavAnim ? ' ruom-card-add-to-fav--anim' : ''}`}
                  style={styles.menuItem}
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setAddToFavAnim(true)
                    setTimeout(() => {
                      onAddToFavorites?.()
                      setMenuOpen(false)
                      setAddToFavAnim(false)
                    }, 320)
                  }}
                  aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <span className="ruom-card-dropdown-star-icon" style={styles.menuItemIconWrap}>
                    <Star
                      size={16}
                      fill={isFavorite ? 'var(--dash-text)' : 'transparent'}
                      stroke={isFavorite ? 'var(--dash-text)' : 'currentColor'}
                    />
                  </span>
                  <span>{isFavorite ? 'Remove from favorites' : 'Add to favorites'}</span>
                </button>
              )}
              {hasAnalyticsAction && (
                <button
                  type="button"
                  className="ruom-card-dropdown-item"
                  style={styles.menuItem}
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    onSeeAnalytics?.()
                    setMenuOpen(false)
                  }}
                >
                  <span style={styles.menuItemIconWrap}>
                    <BarChart3 size={16} />
                  </span>
                  <span>See analytics</span>
                </button>
              )}
              {hasDeleteAction && (
                <button
                  type="button"
                  className="ruom-card-dropdown-item"
                  style={{ ...styles.menuItem, ...styles.menuItemDanger }}
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    onDeleteRuom?.()
                    setMenuOpen(false)
                  }}
                >
                  <span style={styles.menuItemIconWrap}>
                    <Trash2 size={16} />
                  </span>
                  <span>Delete Ruom</span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : null}

      {showStar && (
        <button
          type="button"
          className="ruom-card-star-btn"
          style={styles.starBtn}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onStarClick?.()
          }}
          aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Star
            size={22}
            fill={isFavorite ? 'var(--dash-text)' : 'transparent'}
            stroke={isFavorite ? 'var(--dash-text)' : 'var(--dash-text-muted)'}
          />
        </button>
      )}

      <div
        style={{
          ...styles.cardInner,
          ...(showStar ? styles.cardInnerWithStar : {}),
        }}
      >
        {title && <div style={styles.title}>{title}</div>}
        {subtitle && <div style={styles.subtitle}>{subtitle}</div>}
        {creator && <div style={styles.creator}>{creator}</div>}
      </div>
    </>
  )

  const mouseHandlers = {
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => {
      setHover(false)
      setMenuOpen(false)
    },
  }

  if (slug) {
    const to = linkToEdit ? `/dashboard/ruoms/edit/${slug}` : `/r/${slug}`
    return (
      <Link
        to={to}
        className={cardClassName}
        style={{ ...cardStyle, ...styles.cardLink }}
        {...mouseHandlers}
      >
        {cardContent}
      </Link>
    )
  }

  return (
    <div className={cardClassName} style={cardStyle} {...mouseHandlers}>
      {cardContent}
    </div>
  )
}

const styles = {
  card: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    minHeight: 220,
    padding: 0,
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 16,
    overflow: 'hidden',
    transition: 'border-color 0.2s',
  },
  cardInner: {
    flex: 1,
    padding: '1.5rem 1.5rem 1.25rem',
    minHeight: 0,
  },
  cardInnerWithStar: {
    paddingRight: '3.25rem',
  },
  cardBar: {
    flexShrink: 0,
    width: '100%',
    height: 6,
    backgroundColor: 'var(--dash-text-muted)',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  cardBarTop: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  cardAnalytics: {
    minHeight: 260,
  },
  cardWithStar: {},
  menuWrap: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 5,
  },
  menuTrigger: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    padding: 0,
    border: 'none',
    borderRadius: 8,
    backgroundColor: 'var(--dash-bg)',
    color: 'var(--dash-text)',
    cursor: 'pointer',
  },
  menuDropdown: {
    position: 'absolute',
    top: '100%',
    right: 0,
    marginTop: 4,
    minWidth: 190,
    padding: '0.25rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
  },
  menuItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.5rem 0.75rem',
    border: 'none',
    borderRadius: 6,
    background: 'none',
    fontSize: '0.9rem',
    color: 'var(--dash-text)',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
  },
  menuItemIconWrap: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuItemDanger: {
    color: 'var(--dash-danger, #dc2626)',
  },
  starBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 4,
    border: 'none',
    background: 'none',
    cursor: 'pointer',
    color: 'var(--dash-text-muted)',
  },
  title: {
    fontSize: '1.35rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    marginBottom: '0.35rem',
  },
  subtitle: {
    fontSize: '0.95rem',
    color: 'var(--dash-text-muted)',
  },
  creator: {
    position: 'absolute',
    bottom: '1.25rem',
    left: '1.5rem',
    fontSize: '0.8rem',
    color: 'var(--dash-text-muted)',
  },
  cardLink: {
    textDecoration: 'none',
    color: 'inherit',
    cursor: 'pointer',
  },
}
