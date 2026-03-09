import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, ChevronDown } from 'lucide-react'
import LandingHeader from '../components/LandingHeader'
import { TOOL_FAQ_IMAGE } from '../lib/toolPageData'

const LOGO_DARK = '/ruomlogodarkmode-removebg-preview.png'

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    priceMonthly: '€0',
    priceYearly: null,
    tagline: 'Forever',
    cta: 'Start for free →',
    ctaHref: '/auth',
    ctaFilled: false,
    popular: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    priceMonthly: '€8/month',
    priceYearly: '€80/year',
    tagline: 'or €80/year',
    cta: 'Start Pro →',
    ctaHref: '/auth',
    ctaFilled: true,
    popular: true,
  },
  {
    id: 'business',
    name: 'Business',
    priceMonthly: '€20/person/month',
    priceYearly: '€192/year',
    tagline: 'or €192/year',
    cta: 'Contact us →',
    ctaHref: '/auth',
    ctaFilled: false,
    popular: false,
  },
]

const COMPARISON_ROWS = [
  { feature: 'Ruoms', free: '3 active Ruoms', pro: 'Unlimited', business: 'Unlimited' },
  { feature: 'Storage', free: '2GB', pro: '25GB', business: '100GB' },
  { feature: 'Spaces per Ruom', free: '3', pro: 'Unlimited', business: 'Unlimited' },
  { feature: 'Username & Inbox', free: true, pro: true, business: true },
  { feature: 'Ruom Branding', free: 'Visible', pro: 'Hidden', business: 'Hidden' },
  { feature: 'Analytics', free: 'Basic', pro: 'Full', business: 'Full' },
  { feature: 'What was viewed', free: false, pro: true, business: true },
  { feature: 'Devices & countries', free: false, pro: true, business: true },
  { feature: 'Expiration', free: '14 days', pro: 'Never', business: 'Never' },
  { feature: 'Password protection', free: false, pro: true, business: true },
  { feature: 'Download lock', free: false, pro: true, business: true },
  { feature: 'Direct video upload', free: 'Up to 50MB', pro: 'Up to 2GB', business: 'Up to 2GB' },
  { feature: 'Chat funktion', free: true, pro: true, business: true },
  { feature: 'Gemeinsam Ruoms erstellen', free: false, pro: true, business: true },
]

const FAQ_ITEMS = [
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. Cancel monthly. No contract. No questions asked.',
  },
  {
    q: 'What happens when my storage is full?',
    a: 'You can\'t upload new files until you free up storage or upgrade.',
  },
  {
    q: 'What happens to my Ruoms after 14 days on the Free plan?',
    a: 'They get archived. You can reactivate them when you upgrade to Pro.',
  },
  {
    q: 'Can I switch from Pro to Free?',
    a: 'Yes. Anytime. Your data is kept for 30 days.',
  },
  {
    q: 'Do you accept credit cards?',
    a: 'Visa, Mastercard, and PayPal. All prices include VAT.',
  },
]

function Cell({ value }) {
  if (value === true) return <Check size={18} strokeWidth={2.5} className="pricing-table-check" aria-hidden />
  if (value === false) return <span className="pricing-table-dash" aria-hidden>—</span>
  return <span className="pricing-table-text-value">{value}</span>
}

export default function Pricing() {
  const [logoError, setLogoError] = useState(false)
  const [billingCycle, setBillingCycle] = useState('monthly') // 'monthly' | 'yearly'
  const [openFaqIndex, setOpenFaqIndex] = useState(null)

  return (
    <div className="landing-page pricing-page page-enter">
      <LandingHeader />

      <main className="pricing-main">
        <h1 className="pricing-hero-title">Start to share your work</h1>

        {/* Billing toggle */}
        <div className="pricing-toggle-wrap">
          <button
            type="button"
            className={`pricing-toggle-btn ${billingCycle === 'monthly' ? 'is-active' : ''}`}
            onClick={() => setBillingCycle('monthly')}
          >
            Monthly
          </button>
          <button
            type="button"
            className={`pricing-toggle-btn ${billingCycle === 'yearly' ? 'is-active' : ''}`}
            onClick={() => setBillingCycle('yearly')}
          >
            Yearly
            <span className="pricing-toggle-badge">25% off</span>
          </button>
        </div>

        {/* Pricing cards */}
        <div className="landing-pricing-v2-grid" style={{ maxWidth: 1080, margin: '0 auto 6rem' }}>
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
            <p className="landing-pricing-v2-price">{billingCycle === 'monthly' ? '8 €/month' : '80 €/year'}</p>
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
            <p className="landing-pricing-v2-price">{billingCycle === 'monthly' ? '20 €/person/month' : '192 €/person/year'}</p>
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

        {/* Comparison table with plan columns as header */}
        <section className="pricing-table-section">
          <h2 className="pricing-table-title">Plan comparison</h2>

          {/* Mobile: card list (shown only via CSS below breakpoint) */}
          <div className="pricing-table-mobile">
            {COMPARISON_ROWS.map((row) => (
              <div key={row.feature} className="pricing-table-mobile-card">
                <div className="pricing-table-mobile-feature">{row.feature}</div>
                <div className="pricing-table-mobile-plans">
                  <div className="pricing-table-mobile-plan-row">
                    <span className="pricing-table-mobile-plan-label">Free</span>
                    <span className="pricing-table-mobile-plan-value"><Cell value={row.free} /></span>
                  </div>
                  <div className="pricing-table-mobile-plan-row">
                    <span className="pricing-table-mobile-plan-label">Pro</span>
                    <span className="pricing-table-mobile-plan-value"><Cell value={row.pro} /></span>
                  </div>
                  <div className="pricing-table-mobile-plan-row">
                    <span className="pricing-table-mobile-plan-label">Business</span>
                    <span className="pricing-table-mobile-plan-value"><Cell value={row.business} /></span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="pricing-table-wrap">
            <table className="pricing-table">
              <thead>
                <tr>
                  <th className="pricing-table-feature-col" aria-label="Feature" />
                  {PLANS.map((plan) => (
                    <th key={plan.id} className={`pricing-table-plan-header ${plan.popular ? 'pricing-table-plan-header--pop' : ''}`}>
                      <div className="pricing-table-plan-header-inner">
                        <span className={`pricing-table-plan-badge ${!plan.popular ? 'pricing-table-plan-badge--hidden' : ''}`}>
                          Popular
                        </span>
                        <span className="pricing-table-plan-name">{plan.name}</span>
                        <span className="pricing-table-plan-price">
                          {plan.id === 'free'
                            ? plan.priceMonthly
                            : billingCycle === 'monthly'
                              ? plan.priceMonthly
                              : plan.priceYearly}
                        </span>
                        <span className="pricing-table-plan-tagline">
                          {plan.id === 'free'
                            ? 'Forever'
                            : billingCycle === 'monthly'
                              ? plan.tagline
                              : '\u00A0'}
                        </span>
                        <Link
                          to={plan.ctaHref}
                          className={`pricing-table-plan-cta ${plan.ctaFilled ? 'pricing-table-plan-cta--filled' : ''}`}
                        >
                          {plan.cta}
                        </Link>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="pricing-table-feature-col">{row.feature}</td>
                    <td><Cell value={row.free} /></td>
                    <td><Cell value={row.pro} /></td>
                    <td><Cell value={row.business} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ */}
        <section className="pricing-faq">
          <h2 className="pricing-faq-title">Frequently asked questions</h2>
          <div className="pricing-faq-layout">
            <div className="pricing-faq-img-col">
              <img src={TOOL_FAQ_IMAGE} alt="" className="pricing-faq-img" loading="lazy" />
            </div>
            <div className="pricing-faq-list">
              {FAQ_ITEMS.map((item, i) => {
                const isOpen = openFaqIndex === i
                return (
                  <div key={item.q} className={`pricing-faq-item${isOpen ? ' is-open' : ''}`}>
                    <button
                      type="button"
                      className="pricing-faq-q"
                      onClick={() => setOpenFaqIndex(isOpen ? null : i)}
                      aria-expanded={isOpen}
                    >
                      <span>{item.q}</span>
                      <ChevronDown size={20} className="pricing-faq-arrow" aria-hidden />
                    </button>
                    <div className="pricing-faq-a-wrap">
                      <div className="pricing-faq-a">
                        {item.a}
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
          {logoError ? (
            <span className="landing-logo-text">RUOM</span>
          ) : (
            <img src={LOGO_DARK} alt="Ruom" className="landing-footer-logo-img" onError={() => setLogoError(true)} />
          )}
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
