import { Link, useParams, Navigate } from 'react-router-dom'
import LandingHeader from '../components/LandingHeader'
import {
  ArrowRight,
  Link2,
  Eye,
  Sparkles,
  FolderOpen,
  FileCheck,
  FileText,
  Image,
  Share2,
  Film,
  Palette,
  LayoutGrid,
  MessageSquare,
  Users,
  LayoutList,
  TrendingUp,
} from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { getUseCase, USE_CASE_SLUGS } from '../lib/useCaseData'
import RuomMockPreview from '../components/RuomMockPreview'

const BENEFIT_ICONS = {
  Link2,
  Eye,
  Sparkles,
  FolderOpen,
  FileCheck,
  FileText,
  Image,
  Share2,
  Film,
  Palette,
  LayoutGrid,
  MessageSquare,
  Users,
  LayoutList,
  TrendingUp,
}

const LOGO_DARK = '/ruomlogodarkmode-removebg-preview.png'

export default function UseCasePage() {
  const { slug } = useParams()
  const [logoError, setLogoError] = useState(false)
  const [visible, setVisible] = useState({ hero: true, benefits: false, share: false, pricing: false, cta: false })
  const heroRef = useRef(null)
  const benefitsRef = useRef(null)
  const shareRef = useRef(null)
  const pricingRef = useRef(null)
  const ctaRef = useRef(null)
  const useCase = getUseCase(slug)

  useEffect(() => {
    const keys = ['hero', 'benefits', 'share', 'pricing', 'cta']
    const refs = [heroRef, benefitsRef, shareRef, pricingRef, ctaRef]
    const observers = refs.map((ref, i) => {
      const el = ref?.current
      if (!el) return null
      const isCta = keys[i] === 'cta'
      const obs = new IntersectionObserver(
        ([entry]) => setVisible((v) => ({ ...v, [keys[i]]: entry.isIntersecting })),
        isCta ? { threshold: 0.02, rootMargin: '0px 0px 120px 0px' } : { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
      )
      obs.observe(el)
      return obs
    }).filter(Boolean)
    return () => observers.forEach((o) => o.disconnect())
  }, [])

  if (!useCase) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="landing-page use-case-page page-enter">
      <LandingHeader />

      <main className="use-case-main">
        {/* Hero: text left (1/3), image right (2/3) */}
        <section ref={heroRef} className="use-case-hero use-case-section" data-visible={visible.hero}>
          <div className="use-case-hero-content">
            <h1 className="use-case-hero-headline">{useCase.headline}</h1>
            <p className="use-case-hero-subtext">{useCase.subtext}</p>
          </div>
          <div className="use-case-hero-image-wrap">
            <img src={useCase.heroImage} alt={useCase.heroImageAlt} className="use-case-hero-image" />
          </div>
        </section>

        {/* 3 benefit cards with icons and text */}
        <section ref={benefitsRef} className="use-case-benefits use-case-section" data-visible={visible.benefits}>
          <div className="use-case-benefits-grid">
            {useCase.benefits.map((benefit, i) => {
              const IconComponent = BENEFIT_ICONS[benefit.icon] || Link2
              return (
                <div key={i} className="use-case-benefit-rect">
                  <div className="use-case-benefit-icon-wrap">
                    <IconComponent size={28} strokeWidth={1.5} aria-hidden />
                  </div>
                  <h3 className="use-case-benefit-title">{benefit.title}</h3>
                  <p className="use-case-benefit-text">{benefit.description}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* Share: image + text (image left by default; for shareImagePosition 'right' → text left, image right) */}
        <section ref={shareRef} className="use-case-share use-case-section" data-visible={visible.share}>
          <div className={`use-case-share-inner${useCase.shareImagePosition === 'right' ? ' use-case-share-inner--image-right' : ''}`}>
            {useCase.shareImagePosition === 'right' ? (
              <>
                <div className="use-case-share-text">
                  <h2 className="use-case-share-headline">{useCase.shareHeadline ?? 'Share your work in a better way'}</h2>
                  <p className="use-case-share-body">{useCase.shareBody ?? 'One link. Everything inside.'}</p>
                </div>
                <div className="use-case-share-ruom">
                  {useCase.shareImage ? (
                    <div className="use-case-share-img-wrap">
                      <img src={useCase.shareImage} alt={useCase.shareImageAlt || ''} className="use-case-share-img" />
                    </div>
                  ) : (
                    <RuomMockPreview ruomMock={useCase.ruomMock} />
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="use-case-share-ruom">
                  {useCase.shareImage ? (
                    <div className="use-case-share-img-wrap">
                      <img src={useCase.shareImage} alt={useCase.shareImageAlt || ''} className="use-case-share-img" />
                    </div>
                  ) : (
                    <RuomMockPreview ruomMock={useCase.ruomMock} />
                  )}
                </div>
                <div className="use-case-share-text">
                  <h2 className="use-case-share-headline">{useCase.shareHeadline ?? 'Share your work in a better way'}</h2>
                  <p className="use-case-share-body">
                    {useCase.shareBody ?? 'One link. Everything inside. Your recipient opens it and sees exactly what you want them to see – no account, no downloads, no clutter.'}
                  </p>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Pricing */}
        <section ref={pricingRef} id="pricing" className="landing-pricing use-case-pricing use-case-section" data-visible={visible.pricing}>
          <h2 className="landing-section-title">Simple pricing. No surprises.</h2>
          <div className="landing-pricing-grid">
            <div className="landing-pricing-card">
              <h3 className="landing-pricing-name">Free</h3>
              <p className="landing-pricing-tagline">Forever</p>
              <ul className="landing-pricing-features">
                <li>3 active Ruoms</li>
                <li>2GB storage</li>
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
              <p className="landing-pricing-tagline">8€/month</p>
              <ul className="landing-pricing-features">
                <li>Unlimited Ruoms</li>
                <li>25GB storage</li>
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
              <p className="landing-pricing-tagline">20€/person/month</p>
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

        {/* Final CTA – text left, button right, larger */}
        <section ref={ctaRef} className="landing-cta-section use-case-cta use-case-section" data-visible={visible.cta}>
          <div className="landing-cta-inner use-case-cta-inner">
            <div className="landing-cta-content">
              <h2 className="landing-cta-headline">{useCase.ctaHeadline ?? 'See for yourself how Ruom can help you'}</h2>
              <p className="landing-cta-note">{useCase.ctaNote ?? 'Free forever. No credit card. No attachments.'}</p>
            </div>
            <div className="use-case-cta-button-wrap">
              <Link to="/auth" className="landing-cta use-case-cta-btn dashboard-btn-primary">
                <span>Start for free</span>
                <ArrowRight size={24} aria-hidden />
              </Link>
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
            <span className="landing-footer-col-title">Use cases</span>
            {USE_CASE_SLUGS.map((s) => {
              const uc = getUseCase(s)
              return uc ? <Link key={s} to={`/use-cases/${s}`}>{uc.title}</Link> : null
            })}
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
