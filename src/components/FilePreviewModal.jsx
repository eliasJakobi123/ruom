import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X, ExternalLink, Download } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'

let workerSrcSet = false
function setPdfWorker() {
  if (workerSrcSet) return
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
      import.meta.url
    ).href
    workerSrcSet = true
  } catch {
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
    workerSrcSet = true
  }
}

const OFFICE_EXT = /\.(doc|docx|xls|xlsx|ppt|pptx)(\?|$)/i
const AUDIO_EXT = /\.(mp3|wav|ogg|m4a|aac)(\?|$)/i
const AUDIO_TYPE = /^audio\//i

function isOffice(name, type) {
  if (OFFICE_EXT.test(name || '')) return true
  const t = (type || '').toLowerCase()
  return t.includes('word') || t.includes('excel') || t.includes('powerpoint') || t.includes('document') || t.includes('sheet') || t.includes('presentation')
}

function isAudio(name, type) {
  if (AUDIO_EXT.test(name || '')) return true
  return AUDIO_TYPE.test(type || '')
}

function isPdf(name, type) {
  return (type || '').toLowerCase().includes('pdf') || /\.pdf(\?|$)/i.test(name || '')
}

function isVideo(name, type) {
  const t = (type || '').toLowerCase()
  if (t.startsWith('video/')) return true
  return /\.(mp4|webm|mov|m3u8)(\?|$)/i.test(name || '')
}

function isImage(name, type) {
  const t = (type || '').toLowerCase()
  if (t.startsWith('image/')) return true
  return /\.(jpe?g|png|gif|webp|bmp|svg)(\?|$)/i.test(name || '')
}

export default function FilePreviewModal({ isOpen, file, url, onClose, downloadAllowed = false }) {
  const { theme } = useTheme()
  const [pdfPages, setPdfPages] = useState([])
  const [pdfLoading, setPdfLoading] = useState(false)
  const [pdfError, setPdfError] = useState(null)
  const videoRef = useRef(null)
  const hlsRef = useRef(null)

  const name = file?.file_name || file?.name || 'File'
  const type = (file?.file_type || file?.type || '').toLowerCase()

  useEffect(() => {
    if (!isOpen || !url) return
    if (type === 'link') return
    if (isPdf(name, type)) {
      setPdfWorker()
      setPdfLoading(true)
      setPdfError(null)
      setPdfPages([])
      let cancelled = false
      const loadPdf = async () => {
        try {
          const res = await fetch(url, { mode: 'cors' })
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          const data = await res.arrayBuffer()
          if (cancelled) return
          const pdf = await pdfjsLib.getDocument(data).promise
          if (cancelled) return
          const num = pdf.numPages
          const pages = await Promise.all(
            Array.from({ length: num }, (_, i) =>
              pdf.getPage(i + 1).then((page) => {
                const scale = 1.5
                const viewport = page.getViewport({ scale })
                return { page, viewport }
              })
            )
          )
          if (!cancelled) setPdfPages(pages)
        } catch (e) {
          if (!cancelled) setPdfError(e?.message || 'Failed to load PDF')
        } finally {
          if (!cancelled) setPdfLoading(false)
        }
      }
      loadPdf()
      return () => { cancelled = true }
    }
    return () => {}
  }, [isOpen, url, name, type])

  useEffect(() => {
    if (!isOpen || !url || !videoRef.current) return
    if (!isVideo(name, type)) return
    const isHls = url.includes('.m3u8')
    if (isHls) {
      import('hls.js').then((Hls) => {
        if (Hls.default.isSupported()) {
          const hls = new Hls.default()
          hlsRef.current = hls
          hls.loadSource(url)
          hls.attachMedia(videoRef.current)
          hls.on(Hls.default.Events.MANIFEST_PARSED, () => {})
        } else if (videoRef.current?.canPlayType('application/vnd.apple.mpegurl')) {
          videoRef.current.src = url
        }
      })
      return () => {
        if (hlsRef.current) {
          hlsRef.current.destroy()
          hlsRef.current = null
        }
      }
    } else {
      videoRef.current.src = url
    }
  }, [isOpen, url, name, type])

  if (!isOpen) return null

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose?.()
  }

  const renderContent = () => {
    if (type === 'link') {
      const linkUrl = url || file?.storage_path
      return (
        <div style={styles.linkCard}>
          <p style={styles.linkTitle}>{name}</p>
          <p style={styles.linkUrl}>{linkUrl}</p>
          <a
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="dashboard-btn-primary"
            style={styles.openLinkBtn}
          >
            <ExternalLink size={18} />
            Open link
          </a>
        </div>
      )
    }
    if (isImage(name, type)) {
      return (
        <div style={styles.imgWrap}>
          <img src={url} alt="" style={styles.img} />
        </div>
      )
    }
    if (isPdf(name, type)) {
      if (pdfError) {
        return (
          <div style={styles.pdfFallback}>
            <p style={styles.error}>{pdfError}</p>
            <p style={styles.fallbackHint}>You can open the PDF in a new tab:</p>
            <a href={url} target="_blank" rel="noopener noreferrer" className="dashboard-btn-primary" style={styles.openPdfBtn}>
              Open PDF in new tab
            </a>
            <iframe title={name} src={url} style={styles.pdfIframe} />
          </div>
        )
      }
      if (pdfLoading && pdfPages.length === 0) return <p style={styles.loading}>Loading PDF…</p>
      return (
        <div style={styles.pdfWrap}>
          {pdfPages.map(({ page, viewport }, i) => (
            <PdfPageCanvas key={i} page={page} viewport={viewport} />
          ))}
        </div>
      )
    }
    if (isVideo(name, type)) {
      return (
        <div style={styles.videoWrap}>
          <video
            ref={videoRef}
            controls
            playsInline
            style={styles.video}
          />
        </div>
      )
    }
    if (isAudio(name, type)) {
      return (
        <div style={styles.audioWrap}>
          <audio controls src={url} style={styles.audio} />
          <p style={styles.audioLabel}>{name}</p>
        </div>
      )
    }
    if (isOffice(name, type)) {
      const officeUrl = `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(url)}`
      return (
        <iframe
          title={name}
          src={officeUrl}
          style={styles.iframe}
        />
      )
    }
    return (
      <div style={styles.fallback}>
        <p>Preview not available for this file type.</p>
        <a href={url} target="_blank" rel="noopener noreferrer" className="dashboard-btn-primary" style={styles.downloadLink}>
          Open / Download
        </a>
      </div>
    )
  }

  return createPortal(
    <div
      className="dashboard-wrapper"
      data-theme={theme}
      style={styles.overlay}
      onClick={handleBackdropClick}
    >
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <span style={styles.title} title={name}>{name}</span>
          <button type="button" style={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={24} />
          </button>
        </div>
        <div style={styles.body}>{renderContent()}</div>
        {downloadAllowed && url && type !== 'link' && (
          <div style={styles.footer}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              download
              style={styles.downloadBtn}
            >
              <Download size={18} />
              Download
            </a>
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}

function PdfPageCanvas({ page, viewport }) {
  const canvasRef = useRef(null)
  useEffect(() => {
    if (!canvasRef.current || !page) return
    const ctx = canvasRef.current.getContext('2d')
    page.render({ canvasContext: ctx, viewport }).promise.catch(() => {})
  }, [page, viewport])
  return (
    <canvas
      ref={canvasRef}
      width={viewport.width}
      height={viewport.height}
      style={{ display: 'block', marginBottom: 16, maxWidth: '100%', height: 'auto' }}
    />
  )
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10000,
    padding: 24,
  },
  modal: {
    width: '100%',
    maxWidth: 900,
    maxHeight: '90vh',
    backgroundColor: 'var(--dash-card)',
    borderRadius: 16,
    boxShadow: '0 24px 64px rgba(0,0,0,0.3)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem 1.25rem',
    borderBottom: '1px solid var(--dash-border)',
    flexShrink: 0,
  },
  title: {
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    maxWidth: 'calc(100% - 48px)',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: '50%',
    border: 'none',
    backgroundColor: 'transparent',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    overflow: 'auto',
    padding: '1.25rem',
    minHeight: 200,
  },
  imgWrap: { display: 'flex', justifyContent: 'center', alignItems: 'center' },
  img: { maxWidth: '100%', maxHeight: '75vh', objectFit: 'contain' },
  pdfWrap: { display: 'flex', flexDirection: 'column', alignItems: 'center' },
  pdfFallback: { padding: 24, textAlign: 'center' },
  loading: { color: 'var(--dash-text-muted)', textAlign: 'center', padding: 24 },
  error: { color: '#dc2626', textAlign: 'center', padding: '0 0 12px 0' },
  fallbackHint: { fontSize: '0.9rem', color: 'var(--dash-text-muted)', marginBottom: 12 },
  openPdfBtn: { display: 'inline-block', marginBottom: 16, padding: '0.6rem 1.25rem' },
  pdfIframe: { width: '100%', height: '70vh', border: 'none', borderRadius: 8 },
  videoWrap: { display: 'flex', justifyContent: 'center' },
  video: { width: '100%', maxHeight: '75vh', borderRadius: 8 },
  audioWrap: { padding: 24 },
  audio: { width: '100%', marginBottom: 8 },
  audioLabel: { fontSize: '0.9rem', color: 'var(--dash-text-muted)', marginTop: 8 },
  iframe: { width: '100%', height: '75vh', border: 'none', borderRadius: 8 },
  linkCard: {
    padding: 24,
    textAlign: 'center',
  },
  linkTitle: { fontSize: '1.1rem', fontWeight: 600, color: 'var(--dash-text)', marginBottom: 8 },
  linkUrl: { fontSize: '0.9rem', color: 'var(--dash-text-muted)', marginBottom: 16, wordBreak: 'break-all' },
  openLinkBtn: { display: 'inline-flex', alignItems: 'center', gap: 8, padding: '0.6rem 1.25rem' },
  fallback: { padding: 24, textAlign: 'center' },
  downloadLink: { display: 'inline-block', marginTop: 12 },
  footer: {
    padding: '0.75rem 1.25rem',
    borderTop: '1px solid var(--dash-border)',
    flexShrink: 0,
    display: 'flex',
    justifyContent: 'flex-end',
  },
  downloadBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    padding: '0.5rem 1rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--dash-text)',
    backgroundColor: 'var(--dash-bg)',
    border: '1px solid var(--dash-border)',
    borderRadius: 8,
    textDecoration: 'none',
    cursor: 'pointer',
  },
}
