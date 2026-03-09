import { useState, useRef, useEffect } from 'react'

/**
 * Inline editable field – click to edit, no popup.
 * May be empty.
 */
export default function InlineEditable({
  value = '',
  onChange,
  placeholder = 'Click to edit…',
  tag: Tag = 'div',
  style = {},
  multiline = false,
  maxLength,
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [hover, setHover] = useState(false)
  const [localValue, setLocalValue] = useState(value)
  const inputRef = useRef(null)

  useEffect(() => {
    setLocalValue(value)
  }, [value])

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select?.()
    }
  }, [isEditing])

  const handleBlur = () => {
    setIsEditing(false)
    const trimmed = localValue.trim()
    if (trimmed !== value) onChange?.(trimmed)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !multiline) {
      e.preventDefault()
      inputRef.current?.blur()
    }
    if (e.key === 'Escape') {
      setLocalValue(value)
      setIsEditing(false)
      inputRef.current?.blur()
    }
  }

  if (isEditing) {
    return multiline ? (
      <textarea
        ref={inputRef}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        maxLength={maxLength}
        style={{
          ...styles.input,
          ...styles.textarea,
          ...style,
        }}
        rows={3}
      />
    ) : (
      <input
        ref={inputRef}
        type="text"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        maxLength={maxLength}
        style={{
          ...styles.input,
          ...style,
        }}
      />
    )
  }

  return (
    <Tag
      role="button"
      tabIndex={0}
      onClick={() => setIsEditing(true)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setIsEditing(true)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        ...styles.display,
        ...(multiline ? styles.displayMultiline : {}),
        ...(hover && !isEditing ? styles.displayHover : {}),
        ...style,
      }}
      aria-label={placeholder}
    >
      {value || <span style={styles.placeholder}>{placeholder}</span>}
    </Tag>
  )
}

const styles = {
  display: {
    outline: 'none',
    cursor: 'text',
    minHeight: '1.5em',
    borderBottomWidth: 2,
    borderBottomStyle: 'solid',
    borderBottomColor: 'transparent',
    transition: 'border-color 0.2s, background-color 0.15s',
  },
  displayHover: {
    borderBottomColor: 'var(--dash-border)',
  },
  displayMultiline: {
    minHeight: '3em',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  placeholder: {
    color: 'var(--dash-text-muted)',
    opacity: 0.8,
  },
  input: {
    width: '100%',
    padding: 0,
    margin: 0,
    border: 'none',
    outline: 'none',
    background: 'transparent',
    font: 'inherit',
    color: 'inherit',
  },
  textarea: {
    resize: 'none',
    minHeight: 60,
  },
}
