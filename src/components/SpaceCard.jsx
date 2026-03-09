import { useState } from 'react'
import { Pencil, Palette, Trash2 } from 'lucide-react'
import { MoreHorizontal } from 'lucide-react'

/**
 * Space card in overview: title, file count, thin border in space color. No preview.
 * On hover shows 3-dot menu (top right) with Delete, Rename, Change colour.
 */
export default function SpaceCard({
  title,
  fileCount = 0,
  borderColor = '#000000',
  isSelected = false,
  onClick,
  onDrop,
  onDelete,
  onRename,
  onChangeColor,
}) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [hover, setHover] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }
  const handleDragLeave = (e) => {
    e.preventDefault()
    setIsDragOver(false)
  }
  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
    const files = e.dataTransfer?.files
    if (files?.length) onDrop?.(Array.from(files))
  }

  const showMenu = (hover || menuOpen) && (onDelete || onRename || onChangeColor)

  return (
    <div
      className="space-card-hover"
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onClick?.()}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false)
        setMenuOpen(false)
      }}
      style={{
        ...styles.card,
        border: '1px solid var(--dash-border)',
        ...(isSelected ? styles.cardSelected : {}),
        ...(isDragOver ? styles.cardDragOver : {}),
      }}
      aria-label={`Space ${title}, ${fileCount} files`}
    >
      <div
        style={{
          ...styles.colorBar,
          backgroundColor: borderColor,
        }}
        aria-hidden
      />
      {showMenu && (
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
            <div
              className="dropdown-enter"
              style={{ ...styles.dropdown, animationDelay: '60ms' }}
              onClick={(e) => e.stopPropagation()}
            >
              {onRename && (
                <button
                  type="button"
                  className="space-card-dropdown-item"
                  style={styles.menuItem}
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRename(); setMenuOpen(false); }}
                >
                  <span style={styles.menuItemIcon}>
                    <Pencil size={16} />
                  </span>
                  <span>Rename</span>
                </button>
              )}
              {onChangeColor && (
                <button
                  type="button"
                  className="space-card-dropdown-item"
                  style={styles.menuItem}
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); onChangeColor(); setMenuOpen(false); }}
                >
                  <span style={styles.menuItemIcon}>
                    <Palette size={16} />
                  </span>
                  <span>Change colour</span>
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  className="space-card-dropdown-item"
                  style={styles.menuItem}
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(); setMenuOpen(false); }}
                >
                  <span style={styles.menuItemIcon}>
                    <Trash2 size={16} />
                  </span>
                  <span>Delete</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
      <div style={styles.title}>{title}</div>
      <div style={styles.fileCount}>
        {fileCount} {fileCount === 1 ? 'file' : 'files'}
      </div>
    </div>
  )
}

const styles = {
  card: {
    position: 'relative',
    minHeight: 220,
    padding: '1.25rem',
    paddingBottom: '1.75rem',
    backgroundColor: 'var(--dash-card)',
    borderRadius: 16,
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  colorBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 5,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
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
  dropdown: {
    position: 'absolute',
    top: '100%',
    right: 0,
    marginTop: 4,
    minWidth: 160,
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
  menuItemIcon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardSelected: {
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.12)',
  },
  cardDragOver: {
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    transform: 'scale(1.02)',
  },
  title: {
    fontSize: '1.1rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    marginBottom: '0.5rem',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  fileCount: {
    position: 'absolute',
    bottom: '1rem',
    left: '1.25rem',
    fontSize: '0.8rem',
    color: 'var(--dash-text-muted)',
  },
}
