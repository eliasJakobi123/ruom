import { Link, useParams, Navigate } from 'react-router-dom'
import { useState, useRef, useEffect, useCallback } from 'react'
import confetti from 'canvas-confetti'
import LandingHeader from '../components/LandingHeader'
import {
  ArrowRight,
  Upload,
  Loader2,
  Download,
  Sliders,
  ChevronDown,
  FileDown,
  Zap,
  ShieldCheck,
  Gift,
  FilePlus2,
  ImageDown,
  CheckCircle2,
  RotateCcw,
  FileSearch,
  AlertCircle,
} from 'lucide-react'
import { getToolPage, TOOL_FAQ_IMAGE, SITE_URL } from '../lib/toolPageData'
import { compressPdf, mergePdfs, compressImages } from '../lib/toolProcessors'

const HERO_ICONS = { FileDown, FilePlus2, ImageDown }
const LOGO_DARK = '/ruomlogodarkmode-removebg-preview.png'

const LOADING_STEPS = [
  { icon: Upload, label: 'Uploading…', min: 0 },
  { icon: FileSearch, label: 'Analyzing…', min: 22 },
  { icon: Sliders, label: 'Processing…', min: 45 },
  { icon: CheckCircle2, label: 'Almost done…', min: 75 },
]

function useOnScreen(ref, opts = {}) {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref?.current
    if (!el) return
    const o = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setSeen(true) },
      { threshold: 0.12, rootMargin: '0px 0px 40px 0px', ...opts }
    )
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return seen
}

export default function ToolPage() {
  const { toolSlug } = useParams()
  const tool = getToolPage(toolSlug)
  const [logoError, setLogoError] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [hasResult, setHasResult] = useState(false)
  const [openFaqIndex, setOpenFaqIndex] = useState(null)
  const [progress, setProgress] = useState(0)
  const [resultData, setResultData] = useState(null)
  const [error, setError] = useState(null)
  const uploadRef = useRef(null)
  const shareRef = useRef(null)
  const pricingRef = useRef(null)
  const faqRef = useRef(null)
  const howItWorksRef = useRef(null)
  const whatsSpecialRef = useRef(null)

  const shareSeen = useOnScreen(shareRef)
  const pricingSeen = useOnScreen(pricingRef)
  const faqSeen = useOnScreen(faqRef)
  const howItWorksSeen = useOnScreen(howItWorksRef)
  const whatsSpecialSeen = useOnScreen(whatsSpecialRef)

  useEffect(() => {
    setHasResult(false)
    setIsLoading(false)
    setProgress(0)
    setResultData(null)
    setError(null)
    setOpenFaqIndex(null)
  }, [toolSlug])

  useEffect(() => {
    if (!tool) return
    document.title = tool.metaTitle || `${tool.title} | Ruom Tools`
    const faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: tool.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: { '@type': 'Answer', text: faq.a.replace(/<[^>]+>/g, '') },
      })),
    }
    let schemaScript = document.getElementById('tool-faq-schema')
    if (schemaScript) schemaScript.remove()
    schemaScript = document.createElement('script')
    schemaScript.id = 'tool-faq-schema'
    schemaScript.type = 'application/ld+json'
    schemaScript.textContent = JSON.stringify(faqSchema)
    document.head.appendChild(schemaScript)
    let metaDesc = document.querySelector('meta[name="description"]')
    if (!metaDesc) {
      metaDesc = document.createElement('meta')
      metaDesc.name = 'description'
      document.head.appendChild(metaDesc)
    }
    metaDesc.content = tool.metaDescription || tool.tagline
    let canonical = document.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = `${SITE_URL}${tool.canonicalPath || `/tools/${tool.slug}`}`
    return () => {
      document.title = 'Ruom – Your work finally arrives the way it deserves'
      const s = document.getElementById('tool-faq-schema')
      if (s) s.remove()
    }
  }, [tool])

  const startProcessing = useCallback(async (files) => {
    if (!files?.length) return
    const fileList = Array.from(files)
    setIsLoading(true)
    setProgress(0)
    setError(null)
    setResultData(null)

    try {
      let data
      if (toolSlug === 'pdf-compressor') {
        if (fileList.length > 1) throw new Error('Please upload one PDF at a time.')
        data = await compressPdf(fileList[0], (p) => setProgress(p))
      } else if (toolSlug === 'merge-pdf') {
        data = await mergePdfs(fileList, (p) => setProgress(p))
      } else if (toolSlug === 'compress-images') {
        data = await compressImages(fileList, (p) => setProgress(p))
      } else {
        throw new Error('Unknown tool')
      }

      setProgress(100)
      setResultData(data)
      setIsLoading(false)
      setHasResult(true)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        confetti({ particleCount: 35, spread: 60, origin: { y: 0.6 } })
        setTimeout(() => confetti({ particleCount: 18, angle: 60, spread: 45, origin: { x: 0 } }), 120)
        setTimeout(() => confetti({ particleCount: 18, angle: 120, spread: 45, origin: { x: 1 } }), 220)
      }
    } catch (err) {
      setError(err?.message || 'Something went wrong.')
      setIsLoading(false)
      setProgress(0)
    }
  }, [toolSlug])

  const handleDownload = useCallback(() => {
    if (!resultData?.blob) return
    const url = URL.createObjectURL(resultData.blob)
    const a = document.createElement('a')
    a.href = url
    a.download = resultData.filename
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 100)
  }, [resultData])

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true) }
  const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false) }
  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files?.length) startProcessing(e.dataTransfer.files)
  }
  const handleFileInput = (e) => {
    const files = e.target.files
    if (files?.length) startProcessing(files)
    e.target.value = ''
  }

  if (!tool) return <Navigate to="/" replace />

  const HeroIcon = HERO_ICONS[tool.icon]
  const acceptMap = {
    'pdf-compressor': '.pdf,application/pdf',
    'merge-pdf': '.pdf,application/pdf',
    'compress-images': 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp',
  }

  return (
    <div className="tool-page page-enter">
      <LandingHeader />

      <main className="tool-page-main">
        {/* ─── Hero ─── */}
        <section className="tool-hero">
          <h1 className="tool-hero-title">{tool.h1 || tool.heroTitle || `Free ${tool.title}`}</h1>
          <p className="tool-hero-tagline">{tool.heroTagline || tool.tagline}</p>

          {error && (
            <div className="tool-error" role="alert">
              <div className="tool-error-icon">
                <AlertCircle size={24} strokeWidth={2} aria-hidden />
              </div>
              <p className="tool-error-text">{error}</p>
              <button type="button" className="tool-error-dismiss" onClick={() => setError(null)} aria-label="Dismiss">
                Dismiss
              </button>
            </div>
          )}
          {!hasResult ? (
            <>
              <div
                ref={uploadRef}
                role="button"
                tabIndex={0}
                className={`tool-upload-zone${isDragging ? ' tool-upload-zone--drag' : ''}${isLoading ? ' tool-upload-zone--busy' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => !isLoading && uploadRef.current?.querySelector('input[type="file"]')?.click()}
                onKeyDown={(e) => { if (!isLoading && (e.key === 'Enter' || e.key === ' ')) uploadRef.current?.querySelector('input[type="file"]')?.click() }}
              >
                <input
                  type="file"
                  accept={acceptMap[toolSlug] || '.pdf'}
                  multiple={toolSlug === 'merge-pdf' || toolSlug === 'compress-images'}
                  className="tool-upload-hidden"
                  aria-label="Upload file"
                  onChange={handleFileInput}
                />
                {isLoading ? (
                  <div className="tool-upload-progress">
                    {(() => {
                      const step = LOADING_STEPS.filter(s => progress >= s.min).pop() || LOADING_STEPS[0]
                      const StepIcon = step.icon
                      const stepIndex = LOADING_STEPS.indexOf(step)
                      return (
                        <>
                          <div className="tool-upload-progress-main" key={stepIndex}>
                            <div className="tool-upload-step-icon-wrap">
                              <StepIcon size={44} strokeWidth={1.5} aria-hidden />
                            </div>
                            <p className="tool-upload-progress-label">{step.label}</p>
                          </div>
                          <div className="tool-upload-progress-bar">
                            <div className="tool-upload-progress-fill" style={{ width: `${progress}%` }} />
                          </div>
                        </>
                      )
                    })()}
                  </div>
                ) : (
                  <div className="tool-upload-idle">
                    <div className="tool-upload-icon-wrap">
                      <Upload size={36} strokeWidth={1.5} aria-hidden />
                    </div>
                    <p className="tool-upload-text">{tool.uploadTitle}</p>
                    <p className="tool-upload-hint">{tool.uploadHint}</p>
                  </div>
                )}
              </div>
              <p className="tool-upload-legal">
                By uploading you agree to our <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy Policy</Link>.
              </p>
            </>
          ) : (
            <div className="tool-result">
              <div className="tool-result-card">
                <div className="tool-result-check">
                  <CheckCircle2 size={48} strokeWidth={1.5} aria-hidden />
                </div>
                <h2 className="tool-result-title">{tool.resultTitle}</h2>
                {(resultData?.stats || tool.resultSavings) && (
                  <div className="tool-result-savings">
                    <div className="tool-result-savings-item">
                      <span className="tool-result-savings-label">Original</span>
                      <span className="tool-result-savings-value">{(resultData?.stats || tool.resultSavings).original}</span>
                    </div>
                    <div className="tool-result-savings-divider" aria-hidden />
                    <div className="tool-result-savings-item tool-result-savings-item--compressed">
                      <span className="tool-result-savings-label">Compressed</span>
                      <span className="tool-result-savings-value-wrap">
                        <span className="tool-result-savings-value">{(resultData?.stats || tool.resultSavings).compressed}</span>
                        <span className="tool-result-savings-badge">(-{(resultData?.stats || tool.resultSavings).percent}%) ✓</span>
                      </span>
                    </div>
                  </div>
                )}
                <p className="tool-result-hint">{tool.resultHint}</p>
                <div className="tool-result-actions">
                  <button type="button" className="tool-result-btn tool-result-btn--primary" onClick={handleDownload} disabled={!resultData?.blob} title={resultData?.blob ? 'Download' : undefined}>
                    <Download size={20} aria-hidden />
                    <span>Download</span>
                  </button>
                  <button type="button" className="tool-result-btn tool-result-btn--ghost" onClick={() => { setHasResult(false); setProgress(0); setResultData(null); setError(null) }}>
                    <RotateCcw size={18} aria-hidden />
                    <span>Try another</span>
                  </button>
                </div>
              </div>
              <div className="tool-result-promo">
                <div className="tool-result-promo-img-wrap">
                  <img src="/Gemini_Generated_Image_3jubze3jubze3jub.png" alt="" className="tool-result-promo-img" loading="lazy" />
                </div>
                <h3 className="tool-result-promo-title">Share your work the way it deserves<br />with Ruom.</h3>
                <Link to="/auth" className="tool-result-promo-cta">
                  <span>Get started free</span>
                  <ArrowRight size={18} aria-hidden />
                </Link>
              </div>
            </div>
          )}
        </section>

        {tool.howItWorks && (
          <section ref={howItWorksRef} className={`tool-how${howItWorksSeen ? ' is-visible' : ''}`}>
            <h2 className="tool-section-heading">How it works</h2>
            <div className="tool-how-steps">
              {tool.howItWorks.map((item) => (
                <div key={item.step} className="tool-how-step">
                  <span className="tool-how-num">{item.step}</span>
                  <div className="tool-how-content">
                    <h3 className="tool-how-title">{item.title}</h3>
                    <p className="tool-how-text">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ─── Pricing ─── */}
        <section ref={pricingRef} className={`landing-pricing use-case-pricing use-case-section tool-pricing${pricingSeen ? ' is-visible' : ''}`} data-visible={pricingSeen}>
          <h2 className="landing-section-title">Share with Ruom. Start for free.</h2>
          <div className="landing-pricing-grid">
            <div className="landing-pricing-card">
              <h3 className="landing-pricing-name">Free</h3>
              <p className="landing-pricing-tagline">Forever</p>
              <ul className="landing-pricing-features">
                <li>3 active Ruoms</li>
                <li>2 GB storage</li>
                <li>Basic analytics</li>
                <li>Ruom branding</li>
              </ul>
              <Link to="/auth" className="landing-pricing-cta dashboard-btn-primary">
                <span>Start for free</span>
                <ArrowRight size={18} aria-hidden />
              </Link>
            </div>
            <div className="landing-pricing-card landing-pricing-card-pro">
              <h3 className="landing-pricing-name">Pro</h3>
              <p className="landing-pricing-tagline">8 €/month</p>
              <ul className="landing-pricing-features">
                <li>Unlimited Ruoms</li>
                <li>25 GB storage</li>
                <li>Full analytics</li>
                <li>No branding</li>
                <li>Password protection</li>
                <li>Download control</li>
                <li>Custom domain</li>
              </ul>
              <Link to="/auth" className="landing-pricing-cta dashboard-btn-primary">
                <span>Start Pro</span>
                <ArrowRight size={18} aria-hidden />
              </Link>
            </div>
            <div className="landing-pricing-card">
              <h3 className="landing-pricing-name">Business</h3>
              <p className="landing-pricing-tagline">20 €/person/month</p>
              <ul className="landing-pricing-features">
                <li>Everything in Pro</li>
                <li>Team inbox</li>
                <li>Shared Ruoms</li>
                <li>Admin dashboard</li>
                <li>Priority support</li>
              </ul>
              <Link to="/auth" className="landing-pricing-cta dashboard-btn-primary">
                <span>Contact us</span>
                <ArrowRight size={18} aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        {/* ─── What's special ─── */}
        <section ref={whatsSpecialRef} className={`tool-whats-special${whatsSpecialSeen ? ' is-visible' : ''}`}>
          <div className="tool-whats-special-inner">
            <div className="tool-whats-special-img-wrap">
              <img src="/Gemini_Generated_Image_vaoypjvaoypjvaoy.png" alt="" className="tool-whats-special-img" loading="lazy" />
            </div>
            <div className="tool-whats-special-content">
              <div className="tool-whats-special-list">
                <div className="tool-whats-special-item">
                  <div className="tool-whats-special-icon"><Zap size={28} strokeWidth={1.5} aria-hidden /></div>
                  <div>
                    <h3 className="tool-whats-special-title">Fast</h3>
                    <p className="tool-whats-special-text">Processing runs in your browser. No upload to our servers. Results in seconds.</p>
                  </div>
                </div>
                <div className="tool-whats-special-item">
                  <div className="tool-whats-special-icon"><ShieldCheck size={28} strokeWidth={1.5} aria-hidden /></div>
                  <div>
                    <h3 className="tool-whats-special-title">Secure</h3>
                    <p className="tool-whats-special-text">Files are processed locally and deleted automatically after one hour. We never store your data.</p>
                  </div>
                </div>
                <div className="tool-whats-special-item">
                  <div className="tool-whats-special-icon"><Gift size={28} strokeWidth={1.5} aria-hidden /></div>
                  <div>
                    <h3 className="tool-whats-special-title">Free</h3>
                    <p className="tool-whats-special-text">No signup, no watermarks, no limits. Use it as often as you need.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Share / Ruom promo ─── */}
        <section ref={shareRef} className={`tool-share${shareSeen ? ' is-visible' : ''}`}>
          <div className="tool-share-glow" aria-hidden />
          <h2 className="tool-share-headline">Share your work the way it deserves<br />with Ruom.</h2>
          <p className="tool-share-body">
            Send one link instead of attachments. Your recipient opens it and sees exactly what you want them to see – no account, no downloads, no clutter.
          </p>
          <Link to="/auth" className="tool-share-cta">
            <span>Start for free</span>
            <ArrowRight size={20} aria-hidden />
          </Link>
        </section>

        {/* ─── FAQ ─── */}
        <section ref={faqRef} className={`tool-faq${faqSeen ? ' is-visible' : ''}`}>
          <h2 className="tool-section-heading">Frequently asked questions</h2>
          <div className="tool-faq-layout">
            <div className="tool-faq-img-col">
              <img src={TOOL_FAQ_IMAGE} alt="" className="tool-faq-img" loading="lazy" />
            </div>
            <div className="tool-faq-list">
              {tool.faqs.map((faq, i) => {
                const isOpen = openFaqIndex === i
                return (
                  <div key={i} className={`tool-faq-item${isOpen ? ' is-open' : ''}`}>
                    <button
                      type="button"
                      className="tool-faq-q"
                      onClick={() => setOpenFaqIndex(isOpen ? null : i)}
                      aria-expanded={isOpen}
                    >
                      <span>{faq.q}</span>
                      <ChevronDown size={20} className="tool-faq-arrow" aria-hidden />
                    </button>
                    <div className="tool-faq-a-wrap">
                      <div className="tool-faq-a">
                        {faq.a}
                        {faq.isRuom && (
                          <>
                            {' '}
                            <Link to="/about" className="tool-faq-ruom-link">Learn more about Ruom &rarr;</Link>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <Link to="/" className="landing-footer-logo" aria-label="Ruom">
          {logoError ? <span className="landing-logo-text">RUOM</span> : <img src={LOGO_DARK} alt="Ruom" className="landing-footer-logo-img" onError={() => setLogoError(true)} />}
        </Link>
        <nav className="landing-footer-nav" aria-label="Footer">
          <div className="landing-footer-col">
            <span className="landing-footer-col-title">Ruom</span>
            <Link to="/about">About</Link>
            <Link to="/pricing">Pricing</Link>
          </div>
          <div className="landing-footer-col">
            <span className="landing-footer-col-title">Ruom Tools</span>
            <Link to="/tools/pdf-compressor">PDF Compressor</Link>
            <Link to="/tools/merge-pdf">Merge PDF</Link>
            <Link to="/tools/compress-images">Compress Images</Link>
          </div>
          <div className="landing-footer-col">
            <span className="landing-footer-col-title">Where Ruom is used</span>
            <Link to="/use-cases/agencies">Agencies</Link>
            <Link to="/use-cases/freelancers">Freelancers</Link>
            <Link to="/use-cases/consulting">Consulting</Link>
            <Link to="/use-cases/construction">Construction</Link>
            <Link to="/use-cases/creatives">Creatives</Link>
            <Link to="/use-cases/technology">Technology</Link>
          </div>
          <div className="landing-footer-col">
            <span className="landing-footer-col-title">Legal</span>
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
            <a href="/imprint">Imprint</a>
          </div>
        </nav>
      </footer>
    </div>
  )
}
