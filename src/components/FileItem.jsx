import { useState, useEffect } from 'react'
import { File, FileText, Image, FileVideo, Link as LinkIcon } from 'lucide-react'
import { supabase } from '../lib/supabase'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'

let pdfWorkerSet = false
function setPdfWorker() {
  if (pdfWorkerSet) return
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
      import.meta.url
    ).href
    pdfWorkerSet = true
  } catch {
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
    pdfWorkerSet = true
  }
}

/**
 * Single file – preview top, title below. compact = smaller for root drop zone.
 * inSpace = inside a space: title at bottom, preview centered in middle, card fills space height.
 * singleItem = when only one file without space: keep card square, don't stretch full width.
 * Remove button only visible on hover.
 */
const IMAGE_EXTENSIONS = /\.(jpe?g|png|gif|webp|bmp|svg)(\?|$)/i
const PDF_EXT = /\.pdf(\?|$)/i
const VIDEO_EXT = /\.(mp4|webm|mov|m3u8)(\?|$)/i

function isImageFile(file) {
  const type = (file.type || '').toLowerCase()
  if (type.startsWith('image/')) return true
  const name = file.name || file.file_name || ''
  return IMAGE_EXTENSIONS.test(name)
}

function isPdfFile(file) {
  const type = (file.type || file.file_type || '').toLowerCase()
  if (type.includes('pdf')) return true
  const name = file.name || file.file_name || ''
  return PDF_EXT.test(name)
}

function isVideoFile(file) {
  const type = (file.type || file.file_type || '').toLowerCase()
  if (type.startsWith('video/')) return true
  const name = file.name || file.file_name || ''
  return VIDEO_EXT.test(name)
}

export default function FileItem({ file, onRemove, onClick, compact = false, inSpace = false, fillCell = false, singleItem = false }) {
  const [hover, setHover] = useState(false)
  const [imgError, setImgError] = useState(false)
  const [linkPreview, setLinkPreview] = useState(null)
  const [linkImgError, setLinkImgError] = useState(false)
  const [faviconError, setFaviconError] = useState(false)
  const [pdfThumb, setPdfThumb] = useState(null)
  const [pdfError, setPdfError] = useState(false)
  const [videoThumb, setVideoThumb] = useState(null)
  const [videoError, setVideoError] = useState(false)
  const linkUrl = (file?.type === 'link' && (file?.storage_path || file?.url)) || null
  const pdfUrl = (isPdfFile(file) && (file?.url || file?.preview)) || null
  const videoUrl = (isVideoFile(file) && (file?.url || file?.preview)) || null

  const linkFavicon = (() => {
    if (file?.type !== 'link' || !linkUrl) return null
    try {
      const host = new URL(linkUrl.startsWith('http') ? linkUrl : `https://${linkUrl}`).hostname
      return `https://www.google.com/s2/favicons?domain=${host}&sz=128`
    } catch {
      return null
    }
  })()

  useEffect(() => {
    setImgError(false)
  }, [file?.url, file?.preview, file?.storage_path])

  useEffect(() => {
    if (file?.type !== 'link' || !linkUrl) {
      setLinkPreview(null)
      setLinkImgError(false)
      setFaviconError(false)
      return
    }
    let cancelled = false
    setLinkImgError(false)
    setFaviconError(false)
    supabase.functions.invoke('get-link-preview', { body: { url: linkUrl } })
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) return
        if (data && (data.title || data.image)) {
          setLinkPreview({ title: data.title || null, image: data.image || null })
        }
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [file?.type, linkUrl])

  useEffect(() => {
    if (!isPdfFile(file) || !pdfUrl || pdfError) {
      setPdfThumb(null)
      return
    }
    let cancelled = false
    setPdfThumb(null)
    setPdfError(false)
    const loadPdfThumb = async () => {
      try {
        setPdfWorker()
        const res = await fetch(pdfUrl, { mode: 'cors' })
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const data = await res.arrayBuffer()
        if (cancelled) return
        const pdf = await pdfjsLib.getDocument(data).promise
        if (cancelled) return
        const page = await pdf.getPage(1)
        const scale = 1.5
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        const ctx = canvas.getContext('2d')
        await page.render({ canvasContext: ctx, viewport }).promise
        if (cancelled) return
        setPdfThumb(canvas.toDataURL('image/jpeg', 0.8))
      } catch {
        if (!cancelled) setPdfError(true)
      }
    }
    loadPdfThumb()
    return () => { cancelled = true }
  }, [file?.type, file?.file_type, file?.name, file?.file_name, pdfUrl, pdfError])

  useEffect(() => {
    if (!isVideoFile(file) || !videoUrl || videoError) {
      setVideoThumb(null)
      return
    }
    let cancelled = false
    setVideoThumb(null)
    setVideoError(false)
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.crossOrigin = 'anonymous'
    const captureFrame = () => {
      if (cancelled || !video.videoWidth) return
      try {
        const canvas = document.createElement('canvas')
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const ctx = canvas.getContext('2d')
        ctx.drawImage(video, 0, 0)
        setVideoThumb(canvas.toDataURL('image/jpeg', 0.8))
      } catch {
        if (!cancelled) setVideoError(true)
      }
    }
    video.addEventListener('loadeddata', captureFrame, { once: true })
    video.addEventListener('error', () => { if (!cancelled) setVideoError(true) }, { once: true })
    video.src = videoUrl
    video.load()
    return () => {
      cancelled = true
      video.src = ''
    }
  }, [file?.type, file?.file_type, file?.name, file?.file_name, videoUrl, videoError])

  const type = (file.type || file.file_type || '').toLowerCase()
  const name = file.name || file.file_name || 'Untitled'

  const getPreview = () => {
    if (isImageFile(file) && !imgError) {
      // Support both browser File/Blob and server file objects (e.g. { name, type, storage_path, preview? })
      const isBlobOrFile = file instanceof globalThis.File || file instanceof globalThis.Blob
      const url =
        (typeof file.preview === 'string' && file.preview) ||
        (typeof file.url === 'string' && file.url) ||
        (isBlobOrFile ? URL.createObjectURL(file) : null)
      if (url) {
        return (
          <div style={styles.previewImgWrap}>
            <img
              src={url}
              alt=""
              style={styles.previewImg}
              onError={() => setImgError(true)}
            />
          </div>
        )
      }
      return <Image size={40} style={{ color: 'var(--dash-text)' }} />
    }
    if (type === 'link') {
      if (linkPreview?.image && !linkImgError) {
        return (
          <div style={styles.previewImgWrap}>
            <img
              src={linkPreview.image}
              alt=""
              style={styles.previewImg}
              onError={() => setLinkImgError(true)}
            />
          </div>
        )
      }
      if (linkFavicon && !faviconError) {
        return (
          <div style={styles.previewImgWrap}>
            <img
              src={linkFavicon}
              alt=""
              style={{ ...styles.previewImg, objectFit: 'contain', padding: 8 }}
              onError={() => setFaviconError(true)}
            />
          </div>
        )
      }
      return <LinkIcon size={40} style={{ color: 'var(--dash-text)' }} />
    }
    if (isPdfFile(file)) {
      if (pdfThumb && !pdfError) {
        return (
          <div style={styles.previewImgWrap}>
            <img src={pdfThumb} alt="" style={styles.previewImg} />
          </div>
        )
      }
      return <FileText size={40} style={{ color: 'var(--dash-text)' }} />
    }
    if (isVideoFile(file)) {
      if (videoThumb && !videoError) {
        return (
          <div style={styles.previewImgWrap}>
            <img src={videoThumb} alt="" style={styles.previewImg} />
          </div>
        )
      }
      return <FileVideo size={40} style={{ color: 'var(--dash-text)' }} />
    }
    return <File size={40} style={{ color: 'var(--dash-text-muted)' }} />
  }

  const handleCardClick = (e) => {
    if (onClick && !e.target.closest('button')) onClick(file)
  }

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick ? handleCardClick : undefined}
      onKeyDown={onClick ? (e) => (e.key === 'Enter' || e.key === ' ') && handleCardClick(e) : undefined}
      style={{
        ...styles.wrap,
        ...(compact ? styles.wrapCompact : {}),
        ...(inSpace ? styles.wrapInSpace : {}),
        ...(inSpace && fillCell ? styles.wrapFillCell : {}),
        ...(singleItem ? styles.wrapSingleItem : {}),
        ...(onClick ? { cursor: 'pointer' } : {}),
      }}
      className={`file-item-enter${inSpace ? ' file-item-card' : ''}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div style={{
        ...styles.preview,
        ...(compact ? styles.previewCompact : {}),
        ...(inSpace ? styles.previewInSpace : {}),
      }}>{getPreview()}</div>
      <div style={{
        ...styles.name,
        ...(compact ? styles.nameCompact : {}),
        ...(inSpace ? styles.nameInSpace : {}),
      }} title={type === 'link' && linkPreview?.title ? linkPreview.title : name}>
        {type === 'link' && linkPreview?.title ? linkPreview.title : name}
      </div>
      {onRemove && (
        <button
          type="button"
          style={{ ...styles.remove, opacity: hover ? 1 : 0, pointerEvents: hover ? 'auto' : 'none' }}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onRemove()
          }}
          aria-label="Remove file"
        >
          ×
        </button>
      )}
    </div>
  )
}

const SPACE_CARD_MIN_HEIGHT = 220

const styles = {
  wrap: {
    position: 'relative',
    flex: '0 0 auto',
    width: 140,
    minWidth: 120,
    maxWidth: 160,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  wrapCompact: {
    width: '100%',
    minWidth: 'unset',
    maxWidth: 'unset',
  },
  wrapInSpace: {
    minHeight: 0,
    height: '100%',
    flex: '1 1 140px',
    minWidth: 120,
    maxWidth: 200,
    alignItems: 'stretch',
    padding: '0.75rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 12,
    boxShadow: '0 1px 4px rgba(0, 0, 0, 0.06)',
  },
  wrapFillCell: {
    width: '100%',
    minWidth: 0,
    maxWidth: 'none',
    flex: 'unset',
  },
  wrapSingleItem: {
    width: 220,
    maxWidth: 220,
    minWidth: 220,
    justifySelf: 'start',
  },
  preview: {
    width: '100%',
    aspectRatio: '1',
    minHeight: 120,
    borderRadius: 10,
    backgroundColor: 'var(--dash-bg)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  previewCompact: {
    aspectRatio: '4/3',
    borderRadius: 8,
    minHeight: 100,
  },
  previewInSpace: {
    flex: 1,
    minHeight: 0,
    aspectRatio: 'unset',
    borderRadius: 8,
  },
  previewImgWrap: {
    width: '100%',
    height: '100%',
  },
  previewImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  name: {
    width: '100%',
    fontSize: '0.85rem',
    color: 'var(--dash-text)',
    marginTop: '0.35rem',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    textAlign: 'center',
  },
  nameCompact: {
    fontSize: '0.85rem',
    width: '100%',
    textAlign: 'center',
  },
  nameInSpace: {
    flexShrink: 0,
    marginTop: '0.5rem',
    marginBottom: 0,
  },
  remove: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: '50%',
    border: 'none',
    background: 'var(--dash-card)',
    color: 'var(--dash-text-muted)',
    fontSize: 14,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
    transition: 'opacity 0.15s ease',
  },
}
