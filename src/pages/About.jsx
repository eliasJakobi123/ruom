import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { motion } from 'framer-motion'
import LandingHeader from '../components/LandingHeader'

const LOGO_DARK = '/ruomlogodarkmode-removebg-preview.png'

export default function About() {
  const [logoError, setLogoError] = useState(false)
  return (
    <div className="landing-page page-enter">
      <LandingHeader />

      <main className="about-main">
        <article className="about-article">
          <motion.div
            className="about-image-wrap"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          >
            <img src="/Gemini_Generated_Image_9blayu9blayu9bla.png" alt="" className="about-image" />
          </motion.div>

          <motion.h1
            className="about-headline"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          >
            We built Ruom because sharing work should feel as good as creating it.
          </motion.h1>

          <motion.p
            className="about-paragraph"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.4, 0, 0.2, 1] }}
          >
            Every day, people spend hours creating something they&apos;re proud of. A brand identity. A music demo. A proposal. A project they&apos;ve poured themselves into. And then they send it as an attachment. Or a Drive link. Or a WeTransfer that expires in seven days. The work deserves better. The moment it reaches someone deserves better.
          </motion.p>

          <motion.p
            className="about-paragraph"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15, ease: [0.4, 0, 0.2, 1] }}
          >
            We kept asking ourselves: why does the delivery always feel so much less than the work itself? Why does something you spent weeks on arrive as attachment_final_v3.pdf in someone&apos;s inbox? There had to be a better way. Not just a better tool. A better moment.
          </motion.p>

          <motion.div
            className="about-section"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: [0.4, 0, 0.2, 1] }}
          >
            <h2 className="about-subheadline">So we built Ruom.</h2>
            <p className="about-paragraph">
              A place for everything you share. One link that opens into a beautiful, structured space. Your files, your videos, your documents – all organized, all instant. Your recipient walks right in. No account. No downloads. No confusion. Just your work, exactly as it deserves to be seen.
            </p>
          </motion.div>

          <motion.div
            className="about-section"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25, ease: [0.4, 0, 0.2, 1] }}
          >
            <h2 className="about-subheadline">We think from the recipient&apos;s perspective. Always.</h2>
            <p className="about-paragraph">
              Every decision we make starts with one question: how does this feel for the person opening the link? Not the person sending it. Not us. The person on the other side. Because that moment – when your work meets the person it was made for – that moment deserves dignity.
            </p>
          </motion.div>

          <motion.p
            className="about-paragraph"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3, ease: [0.4, 0, 0.2, 1] }}
          >
            Ruom is for freelancers who want their client delivery to feel as professional as their work. For agencies who want to know their proposal was actually read. For musicians who want to know their demo was actually heard. For anyone who creates something and wants it to arrive the way it deserves.
          </motion.p>

          <motion.div
            className="about-section"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.35, ease: [0.4, 0, 0.2, 1] }}
          >
            <h2 className="about-subheadline">We&apos;re just getting started.</h2>
            <p className="about-paragraph">
              Ruom is built by a small team that cares deeply about the details. About the moment a link opens. About the animation that plays. About the notification you get when someone finally sees what you made. We&apos;re obsessed with that moment. And we&apos;re building every day to make it better.
            </p>
          </motion.div>

          <motion.div
            className="about-final"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45, ease: [0.4, 0, 0.2, 1] }}
          >
            <p className="about-final-quote">Your work finally arrives the way it deserves.</p>
            <Link to="/auth" className="landing-cta dashboard-btn-primary">
              <span>Start for free</span>
              <ArrowRight size={20} aria-hidden />
            </Link>
          </motion.div>
        </article>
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
