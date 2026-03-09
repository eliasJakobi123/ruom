import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Lock, Eye, Clock, Link2, UserX, BarChart3, FileText, Image, Video, FileType, Copy, Play, X, FolderOpen, ArrowLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform, useInView } from 'framer-motion'
import { getGradientCss } from '../lib/ruomCoverGradients'
import LandingHeader from '../components/LandingHeader'

const LOGO_DARK = '/ruomlogodarkmode-removebg-preview.png'

export default function Landing() {
  const location = useLocation()
  const [logoError, setLogoError] = useState(false)
  const heroRef = useRef(null)
  const ruomScreenRef = useRef(null)
  const value1Ref = useRef(null)
  const value2Ref = useRef(null)
  const value3Ref = useRef(null)
  const useCasesRef = useRef(null)
  const securityRef = useRef(null)
  const pricingRef = useRef(null)
  const ctaRef = useRef(null)

  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768)
  useEffect(() => {
    const mql = window.matchMedia('(max-width: 768px)')
    const handler = (e) => setIsMobile(e.matches)
    mql.addEventListener('change', handler)
    return () => mql.removeEventListener('change', handler)
  }, [])

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const { scrollYProgress: securityScroll } = useScroll({
    target: securityRef,
    offset: ['start end', 'end start'],
  })
  const ruomY = useTransform(scrollYProgress, [0, 0.4, 1], isMobile ? [40, -80, -80] : [60, -140, -140])
  const ruomOpacity = useTransform(scrollYProgress, [0, 0.12, 1], [0.22, 0.8, 1])
  const ruomScale = useTransform(scrollYProgress, [0, 0.4, 1], [0.95, 1, 1])
  const securityWidth = useTransform(securityScroll, [0, 0.15, 0.35, 0.6], isMobile ? ['100%', '100%', '100%', '100%'] : ['32%', '50%', '82%', '85%'])

  /* File cards: start above screen, fly into center as user scrolls (medium speed) */
  const fileFlyProgress = useTransform(scrollYProgress, [0, 0.45], [0, 1])
  const fileCards = [
    { id: 'pdf', startLeft: -10, startTop: -50, startRotate: -12, Icon: FileText, label: 'PDF', size: 'lg' },
    { id: 'doc', startLeft: 94, startTop: -52, startRotate: 10, Icon: FileType, label: 'DOC', size: 'md' },
    { id: 'png', startLeft: 12, startTop: -28, startRotate: -8, Icon: Image, label: 'PNG', size: 'sm' },
    { id: 'video', startLeft: 72, startTop: -32, startRotate: 8, Icon: Video, label: 'Video', size: 'md' },
  ]
  /* Balanced: user sees left (PDF+image) more toward center, right (DOC+video) further out.
   * Left further out (12, 26), right further in (74, 76). */
  const mobileStarts = [
    { left: -10, top: -50 },
    { left: 98, top: -52 },
    { left: 4, top: -28 },
    { left: 90, top: -32 },
  ]
  const mobileTargets = [
    { left: 14, top: 65 },
    { left: 76, top: 60 },
    { left: 26, top: 80 },
    { left: 74, top: 75 },
  ]

  const value1InView = useInView(value1Ref, { amount: 0.3 })
  const value2InView = useInView(value2Ref, { amount: 0.3 })
  const value3InView = useInView(value3Ref, { amount: 0.3 })

  const [value1Seen, setValue1Seen] = useState(false)
  const [value2Seen, setValue2Seen] = useState(false)
  const [value3Seen, setValue3Seen] = useState(false)
  useEffect(() => {
    if (value1InView) setValue1Seen(true)
    if (value2InView) setValue2Seen(true)
    if (value3InView) setValue3Seen(true)
  }, [value1InView, value2InView, value3InView])

  const [visible, setVisible] = useState({
    useCases: false,
    security: false,
    pricing: false,
    cta: false,
  })

  useEffect(() => {
    if (location.hash === '#pricing' && pricingRef.current) {
      pricingRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [location.hash])

  useEffect(() => {
    const keys = ['useCases', 'security', 'pricing', 'cta']
    const refs = [useCasesRef, securityRef, pricingRef, ctaRef]
    const opts = [
      { threshold: 0.08, rootMargin: '0px 0px 60px 0px' },
      { threshold: 0.15, rootMargin: '0px 0px -60px 0px' },
      { threshold: 0.15, rootMargin: '0px 0px -60px 0px' },
      { threshold: 0.15, rootMargin: '0px 0px -60px 0px' },
    ]
    const obs = refs.map((ref, i) => {
      const el = ref?.current
      if (!el) return null
      const o = new IntersectionObserver(
        ([entry]) => setVisible((v) => ({ ...v, [keys[i]]: v[keys[i]] || entry.isIntersecting })),
        opts[i]
      )
      o.observe(el)
      return o
    }).filter(Boolean)
    return () => obs.forEach((o) => o.disconnect())
  }, [])

  return (
    <div className="landing-page page-enter">
      <LandingHeader />

      <main>
        {/* Hero */}
        <section className="landing-hero" ref={heroRef}>
          <div className="landing-hero-content">
          <motion.h1
            className="landing-hero-headline"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          >
            Your work finally arrives the way it deserves.
          </motion.h1>
          <motion.p
            className="landing-hero-sub"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.4, 0, 0.2, 1] }}
          >
            Add your files, videos, documents and more. Send one link. Your recipient walks right in – no downloads, no account, just everything right there.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: [0.4, 0, 0.2, 1] }}
          >
            <Link to="/auth" className="landing-cta dashboard-btn-primary">
              <span>Start for free</span>
              <ArrowRight size={20} aria-hidden />
            </Link>
          </motion.div>
          <motion.p
            className="landing-hero-note"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3, ease: [0.4, 0, 0.2, 1] }}
          >
            Free forever. No credit card.
          </motion.p>
          </div>
          <div className="landing-hero-spacer" aria-hidden />
          <motion.div
            ref={ruomScreenRef}
            className="landing-ruom-screen-wrap"
            style={{
              y: ruomY,
              opacity: ruomOpacity,
              scale: ruomScale,
            }}
          >
            <div className="landing-hero-floating-files" aria-hidden>
              {fileCards.map((card, i) => {
                const tgtLeft = isMobile ? mobileTargets[i].left : 50
                const tgtTop = isMobile ? mobileTargets[i].top : 50
                const startLeft = isMobile ? mobileStarts[i].left : card.startLeft
                const startTop = isMobile ? mobileStarts[i].top : card.startTop
                return (
                  <motion.div
                    key={card.id}
                    className={`landing-hero-preview landing-hero-preview--${card.id}`}
                    style={{
                      left: useTransform(fileFlyProgress, (v) => `${(1 - v) * startLeft + v * tgtLeft}%`),
                      top: useTransform(fileFlyProgress, (v) => `${(1 - v) * startTop + v * tgtTop}%`),
                      x: useTransform(fileFlyProgress, (v) => `${v * (isMobile ? -38 : -50)}%`),
                      y: useTransform(fileFlyProgress, (v) => `${v * (isMobile ? -38 : -50)}%`),
                      rotate: useTransform(fileFlyProgress, (v) => (1 - v) * card.startRotate + v * 0),
                    }}
                  >
                    {card.id === 'pdf' && (
                      <div className="landing-preview-pdf">
                        <div className="landing-preview-pdf-bar" />
                        <div className="landing-preview-pdf-line" />
                        <div className="landing-preview-pdf-line landing-preview-pdf-line--short" />
                        <div className="landing-preview-pdf-line" />
                        <span className="landing-preview-pdf-label">PDF</span>
                      </div>
                    )}
                    {card.id === 'doc' && (
                      <div className="landing-preview-doc">
                        <div className="landing-preview-doc-title" />
                        <div className="landing-preview-doc-line" />
                        <div className="landing-preview-doc-line" />
                        <div className="landing-preview-doc-line landing-preview-doc-line--short" />
                        <span className="landing-preview-doc-label">DOC</span>
                      </div>
                    )}
                    {card.id === 'png' && (
                      <div className="landing-preview-png">
                        <img src="https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=200&h=160&fit=crop" alt="" className="landing-preview-png-img" />
                      </div>
                    )}
                    {card.id === 'video' && (
                      <div className="landing-preview-video">
                        <img src="https://images.unsplash.com/photo-1593062096033-9a26b09da705?w=220&h=150&fit=crop" alt="" className="landing-preview-video-img" />
                        <div className="landing-preview-video-play">
                          <Play size={28} fill="currentColor" />
                        </div>
                      </div>
                    )}
                  </motion.div>
                )
              })}
            </div>
            <div className="landing-browser-mockup">
              <div className="landing-browser-chrome">
                <div className="landing-browser-dots">
                  <span /><span /><span />
                </div>
                <span className="landing-browser-url">ruom.app/r/your-space</span>
              </div>
              <div className="landing-browser-screen">
                <img
                  src="/ruomhero.png"
                  alt=""
                  className="landing-hero-screen-image"
                />
              </div>
            </div>
          </motion.div>
        </section>

        {/* Value blocks: graphic centered first, on scroll (30% in view) graphic slides to side, text slides in */}
        <section className="landing-value-block landing-value-block--right" ref={value1Ref} data-in-view={value1Seen}>
          <div className="landing-value-content">
            <motion.div
              className="landing-value-text"
              initial={false}
              animate={{ x: value1Seen || isMobile ? 0 : -100, opacity: value1Seen ? 1 : 0 }}
              transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
            >
              <h2 className="landing-value-headline">One link. Everything inside.</h2>
              <p className="landing-value-body">
                Create a space for everything you want to share. Files, videos, documents, links – all organized, all in one place. Send one link. That&apos;s it.
              </p>
            </motion.div>
            <div className="landing-value-graphic-wrap">
              <motion.div
                className="landing-value-graphic-inner landing-value-one-link"
                initial={false}
                animate={{ x: 0, scale: isMobile ? 1 : value1Seen ? 0.85 : 1 }}
                transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
              >
                <div className="landing-value-one-link-mockup">
                  <div className="landing-value-one-link-row">
                    <input
                      type="text"
                      readOnly
                      value="https://ruom.app/r/your-space"
                      className="landing-value-one-link-input"
                      aria-hidden
                    />
                    <button type="button" className="landing-value-one-link-copy" aria-hidden>
                      <Copy size={18} />
                      Copy link
                    </button>
                  </div>
                </div>
                <div className="landing-value-one-link-files" aria-hidden>
                  <motion.div
                    className="landing-value-one-link-preview landing-value-one-link-preview--pdf landing-preview-micro"
                    initial={false}
                    animate={{
                      opacity: value1Seen ? 1 : 0,
                      y: value1Seen ? 0 : 10,
                      rotate: -10,
                    }}
                    transition={{ duration: 0.4, delay: 0.1, ease: [0.4, 0, 0.2, 1] }}
                  >
                    <div className="landing-preview-pdf">
                      <div className="landing-preview-pdf-bar" />
                      <div className="landing-preview-pdf-line" />
                      <div className="landing-preview-pdf-line landing-preview-pdf-line--short" />
                      <div className="landing-preview-pdf-line" />
                      <span className="landing-preview-pdf-label">PDF</span>
                    </div>
                  </motion.div>
                  <motion.div
                    className="landing-value-one-link-preview landing-value-one-link-preview--doc landing-preview-micro"
                    initial={false}
                    animate={{
                      opacity: value1Seen ? 1 : 0,
                      y: value1Seen ? 0 : 10,
                      rotate: 8,
                    }}
                    transition={{ duration: 0.4, delay: 0.18, ease: [0.4, 0, 0.2, 1] }}
                  >
                    <div className="landing-preview-doc">
                      <div className="landing-preview-doc-title" />
                      <div className="landing-preview-doc-line" />
                      <div className="landing-preview-doc-line" />
                      <div className="landing-preview-doc-line landing-preview-doc-line--short" />
                      <span className="landing-preview-doc-label">DOC</span>
                    </div>
                  </motion.div>
                  <motion.div
                    className="landing-value-one-link-preview landing-value-one-link-preview--png landing-preview-micro"
                    initial={false}
                    animate={{
                      opacity: value1Seen ? 1 : 0,
                      y: value1Seen ? 0 : 10,
                      rotate: -6,
                    }}
                    transition={{ duration: 0.4, delay: 0.26, ease: [0.4, 0, 0.2, 1] }}
                  >
                    <div className="landing-preview-png">
                      <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=180&h=144&fit=crop" alt="" className="landing-preview-png-img" />
                    </div>
                  </motion.div>
                  <motion.div
                    className="landing-value-one-link-preview landing-value-one-link-preview--video landing-preview-micro"
                    initial={false}
                    animate={{
                      opacity: value1Seen ? 1 : 0,
                      y: value1Seen ? 0 : 10,
                      rotate: 6,
                    }}
                    transition={{ duration: 0.4, delay: 0.34, ease: [0.4, 0, 0.2, 1] }}
                  >
                    <div className="landing-preview-video">
                      <img src="https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=280&h=190&fit=crop" alt="" className="landing-preview-video-img" />
                      <div className="landing-preview-video-play">
                        <Play size={28} fill="currentColor" />
                      </div>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        <section className="landing-value-block landing-value-block--left" ref={value2Ref} data-in-view={value2Seen}>
          <div className="landing-value-content">
            <div className="landing-value-graphic-wrap">
              <motion.div
                className="landing-value-graphic-inner landing-value-space-mockup"
                initial={false}
                animate={{ x: 0, scale: isMobile ? 1 : value2Seen ? 0.85 : 1 }}
                transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
              >
                <div className="landing-space-mockup" aria-hidden>
                  <button type="button" className="landing-space-mockup-back" aria-hidden>
                    <ArrowLeft size={18} />
                    Event Day Photos
                  </button>
                  <div className="landing-space-mockup-grid">
                    <div className="landing-space-mockup-file">
                      <img src="https://images.unsplash.com/photo-1557804506-669a67965ba0?w=280&h=280&fit=crop" alt="" />
                      <span className="landing-space-mockup-filename">Group shot.jpg</span>
                    </div>
                    <div className="landing-space-mockup-file">
                      <img src="https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=280&h=280&fit=crop" alt="" />
                      <span className="landing-space-mockup-filename">Keynote speech.jpg</span>
                    </div>
                    <div className="landing-space-mockup-file">
                      <img src="https://images.unsplash.com/photo-1552664730-d307ca884978?w=280&h=280&fit=crop" alt="" />
                      <span className="landing-space-mockup-filename">Meeting.jpg</span>
                    </div>
                    <div className="landing-space-mockup-file">
                      <img src="https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=280&h=280&fit=crop" alt="" />
                      <span className="landing-space-mockup-filename">Workshop.jpg</span>
                    </div>
                    <div className="landing-space-mockup-file">
                      <img src="https://images.unsplash.com/photo-1553877522-43269d4ea984?w=280&h=280&fit=crop" alt="" />
                      <span className="landing-space-mockup-filename">Work hour.jpg</span>
                    </div>
                    <div className="landing-space-mockup-file">
                      <img src="https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=280&h=280&fit=crop" alt="" />
                      <span className="landing-space-mockup-filename">Meet & greet.jpg</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
            <motion.div
              className="landing-value-text"
              initial={false}
              animate={{ x: value2InView || isMobile ? 0 : 100, opacity: value2InView ? 1 : 0 }}
              transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
            >
              <h2 className="landing-value-headline">No account. No downloads. Ever.</h2>
              <p className="landing-value-body">
                Your recipient opens the link and everything is right there. No signup. No app. No confusion. Just your work, exactly as it deserves to be seen.
              </p>
            </motion.div>
          </div>
        </section>

        <section className="landing-value-block landing-value-block--right" ref={value3Ref} data-in-view={value3Seen}>
          <div className="landing-value-content">
            <motion.div
              className="landing-value-text"
              initial={false}
              animate={{ x: value3Seen || isMobile ? 0 : -100, opacity: value3Seen ? 1 : 0 }}
              transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
            >
              <h2 className="landing-value-headline">See who&apos;s there. Right now.</h2>
              <p className="landing-value-body">
                Know when your work lands. Who opened it. How long they stayed. What they looked at. Real-time. No guessing. No following up.
              </p>
            </motion.div>
            <div className="landing-value-graphic-wrap">
              <motion.div
                className="landing-value-graphic-inner landing-value-analytics"
                initial={false}
                animate={{ x: 0, scale: isMobile ? 1 : value3Seen ? 0.85 : 1 }}
                transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
              >
                <div className="landing-value-analytics-bg" aria-hidden>
                  <div className="landing-value-analytics-bg-mockup">
                    <div className="landing-value-analytics-bg-chrome">
                      <span className="landing-value-analytics-bg-url">ruom.app/r/your-space</span>
                    </div>
                    <img src="/ruomhero.png" alt="" className="landing-value-analytics-bg-img" />
                  </div>
                </div>
                <div className="landing-value-analytics-popup" aria-hidden>
                  <button type="button" className="landing-value-analytics-close" aria-label="Close">
                    <X size={20} />
                  </button>
                  <div className="landing-value-analytics-header">
                    <BarChart3 size={18} />
                    <h3 className="landing-value-analytics-title">Analytics</h3>
                  </div>
                  <p className="landing-value-analytics-subtitle">Pitch Deck Q4</p>
                  <div className="landing-value-analytics-stats">
                    <div className="landing-value-analytics-stat">
                      <span className="landing-value-analytics-stat-value">12</span>
                      <span className="landing-value-analytics-stat-label">opens</span>
                    </div>
                    <div className="landing-value-analytics-stat">
                      <span className="landing-value-analytics-stat-value">4 min</span>
                      <span className="landing-value-analytics-stat-label">avg. active time</span>
                    </div>
                  </div>
                  <div className="landing-value-analytics-section">
                    <span className="landing-value-analytics-section-label">Visitors</span>
                    <ul className="landing-value-analytics-list">
                      <li className="landing-value-analytics-visitor">
                        <span className="landing-value-analytics-visitor-name">Alex K.</span>
                        <span className="landing-value-analytics-visitor-meta">3 min · 2:45 PM</span>
                      </li>
                      <li className="landing-value-analytics-visitor">
                        <span className="landing-value-analytics-visitor-name">Guest</span>
                        <span className="landing-value-analytics-visitor-meta">5 min · 11:20 AM</span>
                      </li>
                    </ul>
                  </div>
                  <div className="landing-value-analytics-section">
                    <span className="landing-value-analytics-section-label">Opened files & spaces</span>
                    <ul className="landing-value-analytics-list">
                      <li className="landing-value-analytics-list-item">
                        <FolderOpen size={16} />
                        <span>Overview</span>
                      </li>
                      <li className="landing-value-analytics-list-item">
                        <FileText size={16} />
                        <span>Proposal.pdf</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Security */}
        <section className="landing-security-wrap" ref={securityRef}>
          <motion.div
            className="landing-security"
            data-visible={visible.security}
            style={{ width: securityWidth }}
          >
            <div className="landing-security-inner">
            <div className="landing-security-top-icon" aria-hidden>
              <Lock size={32} strokeWidth={1.5} />
            </div>
            <h2 className="landing-security-headline">Your work. Your control.</h2>
            <div className="landing-security-rows">
              <div className="landing-security-row landing-security-row--img-right">
                <div className="landing-security-text">
                  <h3 className="landing-security-title">Password Protection</h3>
                  <p className="landing-security-desc">Lock your Ruom for sensitive work.</p>
                </div>
                <div className="landing-security-mockup landing-security-mockup--password">
                  <div className="landing-security-mockup-password">
                    <div className="landing-security-mockup-password-icon"><Lock size={26} /></div>
                    <div className="landing-security-mockup-password-title">This Ruom is protected</div>
                    <div className="landing-security-mockup-password-hint">Enter the password to open.</div>
                    <div className="landing-security-mockup-password-input" />
                    <div className="landing-security-mockup-password-actions">
                      <span className="landing-security-mockup-btn landing-security-mockup-btn--cancel">Cancel</span>
                      <span className="landing-security-mockup-btn landing-security-mockup-btn--open">Open</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="landing-security-row landing-security-row--img-left">
                <div className="landing-security-mockup landing-security-mockup--viewonly">
                  <div className="landing-security-mockup-viewonly">
                    <span className="landing-security-mockup-viewonly-label">View only mode</span>
                    <div className="landing-security-mockup-switch landing-security-mockup-switch--on">
                      <span className="landing-security-mockup-switch-knob" />
                    </div>
                  </div>
                </div>
                <div className="landing-security-text">
                  <h3 className="landing-security-title">View-only Mode</h3>
                  <p className="landing-security-desc">Share without allowing downloads.</p>
                </div>
              </div>
              <div className="landing-security-row landing-security-row--img-right">
                <div className="landing-security-text">
                  <h3 className="landing-security-title">Expiry Dates</h3>
                  <p className="landing-security-desc">Your Ruom disappears when you want it to.</p>
                </div>
                <div className="landing-security-mockup landing-security-mockup--expiry">
                  <div className="landing-security-mockup-expiry">
                    <Clock size={32} className="landing-security-mockup-expiry-icon" />
                    <span className="landing-security-mockup-expiry-label">Expires</span>
                    <span className="landing-security-mockup-expiry-date">Dec 31, 2025</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </motion.div>
        </section>

        {/* Where Ruom is used */}
        <section className="landing-use-cases" ref={useCasesRef} data-visible={visible.useCases}>
          <h2 className="landing-section-title">Where Ruom is used</h2>
          <div className="landing-branchen-grid">
            <Link to="/use-cases/agencies" className="landing-branche-card">
              <div className="landing-branche-img-wrap">
                <img src="/two-coworkers-cooperating-while-using-computer-working-office.jpg" alt="Agency team collaborating" />
              </div>
              <span className="landing-branche-label">Agencies</span>
              <p className="landing-branche-text">Send one link for your next pitch. No more back-and-forth, no zip files. Clients love it.</p>
            </Link>
            <Link to="/use-cases/freelancers" className="landing-branche-card">
              <div className="landing-branche-img-wrap">
                <img src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=480" alt="Freelancer at work" />
              </div>
              <span className="landing-branche-label">Freelancers</span>
              <p className="landing-branche-text">Keep your work samples and handover stuff in one place. Your clients get a single link and you look pro.</p>
            </Link>
            <Link to="/use-cases/consulting" className="landing-branche-card">
              <div className="landing-branche-img-wrap">
                <img src="/explaining-project-points.jpg" alt="Consulting session" />
              </div>
              <span className="landing-branche-label">Consulting</span>
              <p className="landing-branche-text">Share slide decks, worksheets and follow-ups without drowning anyone in emails.</p>
            </Link>
            <Link to="/use-cases/construction" className="landing-branche-card">
              <div className="landing-branche-img-wrap">
                <img src="/site-engineer-construction-site.jpg" alt="Construction site engineer" />
              </div>
              <span className="landing-branche-label">Construction</span>
              <p className="landing-branche-text">Plans, quotes, site photos – all in one Ruom. Clients and partners can open it and find what they need.</p>
            </Link>
            <Link to="/use-cases/creatives" className="landing-branche-card">
              <div className="landing-branche-img-wrap landing-branche-img-wrap--top">
                <img src="/young-woman-traveling-without-covid.jpg" alt="Creative professional" />
              </div>
              <span className="landing-branche-label">Creatives</span>
              <p className="landing-branche-text">Your best work in one link. No clunky portfolios, no “can you send that again?” – just open and scroll.</p>
            </Link>
            <Link to="/use-cases/technology" className="landing-branche-card">
              <div className="landing-branche-img-wrap">
                <img src="https://images.unsplash.com/photo-1531482615713-2afd69097998?w=480" alt="Tech team planning" />
              </div>
              <span className="landing-branche-label">Technology</span>
              <p className="landing-branche-text">Ruom helps with product discovery, idea development and planning. Keep specs, mockups and feedback in one place so the whole team stays on the same page.</p>
            </Link>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="landing-pricing-v2" ref={pricingRef} data-visible={visible.pricing}>
          <h2 className="landing-pricing-v2-title">Free to start. Upgrade when you need more.</h2>
          <div className="landing-pricing-v2-grid">
            <div className="landing-pricing-v2-card">
              <h3 className="landing-pricing-v2-name">Free</h3>
              <p className="landing-pricing-v2-price">Forever</p>
              <ul className="landing-pricing-v2-list">
                <li>3 active Ruoms</li>
                <li>2 GB storage</li>
                <li>Basic analytics</li>
                <li>Ruom branding</li>
              </ul>
              <Link to="/auth" className="landing-pricing-v2-cta">
                <span>Start for free</span>
                <ArrowRight size={18} aria-hidden />
              </Link>
            </div>
            <div className="landing-pricing-v2-card landing-pricing-v2-card--pop">
              <div className="landing-pricing-v2-badge">Popular</div>
              <h3 className="landing-pricing-v2-name">Pro</h3>
              <p className="landing-pricing-v2-price">8 €/month</p>
              <ul className="landing-pricing-v2-list">
                <li>Unlimited Ruoms</li>
                <li>25 GB storage</li>
                <li>Full analytics</li>
                <li>No branding</li>
                <li>Password protection</li>
                <li>Download control</li>
                <li>Custom domain</li>
              </ul>
              <Link to="/auth" className="landing-pricing-v2-cta landing-pricing-v2-cta--filled">
                <span>Start Pro</span>
                <ArrowRight size={18} aria-hidden />
              </Link>
            </div>
            <div className="landing-pricing-v2-card">
              <h3 className="landing-pricing-v2-name">Business</h3>
              <p className="landing-pricing-v2-price">20 €/person/month</p>
              <ul className="landing-pricing-v2-list">
                <li>Everything in Pro</li>
                <li>Team inbox</li>
                <li>Shared Ruoms</li>
                <li>Admin dashboard</li>
                <li>Priority support</li>
              </ul>
              <Link to="/auth" className="landing-pricing-v2-cta">
                <span>Contact us</span>
                <ArrowRight size={18} aria-hidden />
              </Link>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="landing-cta-section" ref={ctaRef} data-visible={visible.cta}>
          <div className="landing-cta-inner">
            <div className="landing-cta-img-wrap">
              <img src="/Gemini_Generated_Image_oox0bpoox0bpoox0.png" alt="" className="landing-cta-img" />
            </div>
            <div className="landing-cta-content">
              <h2 className="landing-cta-headline">Everything you share deserves a place.</h2>
              <Link to="/auth" className="landing-cta dashboard-btn-primary">
                <span>Start for free</span>
                <ArrowRight size={20} aria-hidden />
              </Link>
              <p className="landing-cta-note">Free forever. No credit card. No attachments.</p>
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
