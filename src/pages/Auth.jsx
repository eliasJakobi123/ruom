import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { HiOutlineMail, HiOutlineLockClosed } from 'react-icons/hi'
import { UserCircleIcon } from '@heroicons/react/24/outline'
import { useAuth } from '../context/AuthContext'

const LOGO_DARK = '/ruomlogodarkmode-removebg-preview.png'

const pageVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.3 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
}

const cardVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] } },
}

const stepVariants = {
  initial: { opacity: 0, x: 8 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.25 } },
  exit: { opacity: 0, x: -8, transition: { duration: 0.2 } },
}

const stagger = { animate: { transition: { staggerChildren: 0.06 } } }
const itemVariants = { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 } }

export default function Auth() {
  const location = useLocation()
  const isSignupFromUrl = new URLSearchParams(location.search).get('signup') === '1'
  const [isLogin, setIsLogin] = useState(!isSignupFromUrl)
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [usernameStatus, setUsernameStatus] = useState(null)
  const [usernameChecking, setUsernameChecking] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [logoError, setLogoError] = useState(false)
  const navigate = useNavigate()
  const { signIn, signUp, checkUsernameAvailability, user } = useAuth()

  const redirectParam = new URLSearchParams(location.search).get('redirect')
  const from = redirectParam || location.state?.from?.pathname || '/dashboard'

  if (user) {
    navigate(from, { replace: true })
    return null
  }

  const cleanUsername = (v) => String(v || '').toLowerCase().replace(/^@/, '').replace(/\s/g, '_').slice(0, 30)

  const handleUsernameBlur = async () => {
    const c = cleanUsername(username)
    if (c.length < 3) {
      setUsernameStatus({ available: false, error: 'At least 3 characters' })
      return
    }
    if (!/^[a-z0-9_]+$/.test(c)) {
      setUsernameStatus({ available: false, error: 'Only lowercase, numbers, underscores' })
      return
    }
    setUsernameChecking(true)
    setUsernameStatus(null)
    try {
      const result = await checkUsernameAvailability(c)
      setUsernameStatus(result)
    } catch (e) {
      setUsernameStatus({ available: false, error: e.message })
    } finally {
      setUsernameChecking(false)
    }
  }

  const handleEmailStep = (e) => {
    e.preventDefault()
    setError('')
    const trimmed = email.trim()
    if (!trimmed) {
      setError('Please enter your email.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.')
      return
    }
    setEmail(trimmed)
    setStep(2)
  }

  const handleBackToEmail = () => {
    setStep(1)
    setError('')
    setPassword('')
    if (!isLogin) {
      setName('')
      setUsername('')
      setUsernameStatus(null)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (isLogin) {
        await signIn(email, password)
        navigate(from, { replace: true })
      } else {
        const c = cleanUsername(username)
        if (c.length < 3) {
          setError('Username must be at least 3 characters.')
          setLoading(false)
          return
        }
        if (usernameStatus && !usernameStatus.available) {
          setError('Username is not available.')
          setLoading(false)
          return
        }
        await signUp({
          email,
          password,
          fullName: name.trim() || undefined,
          username: c,
        })
        navigate(from, { replace: true })
      }
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page" style={styles.wrapper}>
      <motion.div
        className="page-enter"
        style={styles.page}
        variants={pageVariants}
        initial="initial"
        animate="animate"
      >
        <motion.div style={styles.card} variants={cardVariants} initial="initial" animate="animate">
        <Link to="/" style={styles.logoWrap} aria-label="Ruom Home">
          {logoError ? (
            <span style={styles.logoText}>Ruom</span>
          ) : (
            <motion.img
              src={LOGO_DARK}
              alt="Ruom"
              style={styles.logo}
              onError={() => setLogoError(true)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            />
          )}
        </Link>
        <h1 style={styles.title}>
          {isLogin ? 'Sign in' : (step === 1 ? 'Create account' : 'Your details')}
        </h1>
        <p style={styles.subtitle}>
          {isLogin ? 'Welcome back.' : (step === 1 ? 'Enter your email, then we\'ll get the rest.' : 'Password, username and name.')}
        </p>

        {error && (
          <motion.p
            style={styles.error}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {error}
          </motion.p>
        )}

        <AnimatePresence mode="wait">
          {isLogin ? (
            <motion.form
              key="login"
              onSubmit={handleSubmit}
              style={styles.form}
              variants={stepVariants}
              initial="initial"
              animate="animate"
            >
              <motion.div variants={stagger} initial="initial" animate="animate" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <motion.div style={styles.inputGroup} variants={itemVariants}>
                  <HiOutlineMail style={styles.inputIcon} />
                  <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={styles.input}
                    required
                  />
                </motion.div>
                <motion.div style={styles.inputGroup} variants={itemVariants}>
                  <HiOutlineLockClosed style={styles.inputIcon} />
                  <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={styles.input}
                    required
                  />
                </motion.div>
                <motion.button
                  type="submit"
                  className="auth-submit-btn"
                  style={styles.submit}
                  disabled={loading}
                  variants={itemVariants}
                  whileHover={!loading ? { scale: 1.01 } : {}}
                  whileTap={!loading ? { scale: 0.99 } : {}}
                >
                  {loading ? 'Please wait…' : 'Sign in'}
                </motion.button>
              </motion.div>
            </motion.form>
          ) : step === 1 ? (
            <motion.form
              key="step1"
              onSubmit={handleEmailStep}
              style={styles.form}
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <motion.div variants={stagger} initial="initial" animate="animate" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <motion.div style={styles.inputGroup} variants={itemVariants}>
                  <HiOutlineMail style={styles.inputIcon} />
                  <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={styles.input}
                    required
                  />
                </motion.div>
                <motion.button type="submit" className="auth-submit-btn" style={styles.submit} variants={itemVariants} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                  Continue
                </motion.button>
              </motion.div>
            </motion.form>
          ) : (
            <motion.form
              key="step2"
              onSubmit={handleSubmit}
              style={styles.form}
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <motion.div variants={stagger} initial="initial" animate="animate" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <motion.div style={styles.inputGroup} variants={itemVariants}>
                  <UserCircleIcon style={styles.inputIcon} />
                  <input
                    type="text"
                    placeholder="Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={styles.input}
                  />
                </motion.div>
                <motion.div style={styles.inputGroup} variants={itemVariants}>
                  <UserCircleIcon style={styles.inputIcon} />
                  <input
                    type="text"
                    placeholder="Username (e.g. johndoe)"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value)
                      setUsernameStatus(null)
                    }}
                    onBlur={handleUsernameBlur}
                    style={{
                      ...styles.input,
                      ...(usernameStatus?.available ? styles.inputSuccess : {}),
                      ...(usernameStatus && !usernameStatus.available ? styles.inputError : {}),
                    }}
                  />
                  {usernameChecking && <span style={styles.status}>Checking…</span>}
                  {usernameStatus && !usernameChecking && (
                    <span style={usernameStatus.available ? styles.statusOk : styles.statusErr}>
                      {usernameStatus.available ? 'Available' : (usernameStatus.error || 'Taken')}
                    </span>
                  )}
                </motion.div>
                <motion.div style={styles.inputGroup} variants={itemVariants}>
                  <HiOutlineLockClosed style={styles.inputIcon} />
                  <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={styles.input}
                    required
                    minLength={6}
                  />
                </motion.div>
                <motion.p style={styles.termsHint} variants={itemVariants}>
                  By creating an account you agree to our{' '}
                  <Link to="/terms" style={styles.termsLink}>Terms</Link>
                  {' '}and{' '}
                  <Link to="/privacy" style={styles.termsLink}>Privacy Policy</Link>.
                </motion.p>
                <motion.button
                  type="submit"
                  className="auth-submit-btn"
                  style={styles.submit}
                  disabled={loading}
                  variants={itemVariants}
                  whileHover={!loading ? { scale: 1.01 } : {}}
                  whileTap={!loading ? { scale: 0.99 } : {}}
                >
                  {loading ? 'Please wait…' : 'Create account'}
                </motion.button>
                <motion.button type="button" onClick={handleBackToEmail} style={styles.backBtn} variants={itemVariants}>
                  ← Different email
                </motion.button>
              </motion.div>
            </motion.form>
          )}
        </AnimatePresence>

        <motion.p
          style={styles.toggle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin)
              setStep(1)
              setError('')
              setUsernameStatus(null)
            }}
            style={styles.toggleBtn}
          >
            {isLogin ? 'Sign up' : 'Sign in'}
          </button>
        </motion.p>
        </motion.div>
      </motion.div>

      <footer className="landing-footer" style={styles.footerCloser}>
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
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/imprint">Imprint</Link>
          </div>
        </nav>
      </footer>
    </div>
  )
}

const styles = {
  wrapper: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#ffffff',
  },
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem',
  },
  card: {
    width: '100%',
    maxWidth: 400,
    padding: '2.5rem',
    border: '1px solid #e2e8f0',
    borderRadius: 16,
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)',
  },
  logoWrap: {
    display: 'block',
    marginBottom: '1.5rem',
    textAlign: 'center',
  },
  logo: {
    height: 36,
    width: 'auto',
    display: 'inline-block',
    filter: 'invert(1)', // white → black on light background
  },
  logoText: {
    color: '#0f172a',
    fontSize: '1.25rem',
    fontWeight: 700,
  },
  backBtn: {
    display: 'block',
    width: '100%',
    marginTop: '0.5rem',
    padding: '0.5rem',
    background: 'none',
    border: 'none',
    color: '#64748b',
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  title: {
    fontSize: '1.75rem',
    fontWeight: 700,
    margin: 0,
    marginBottom: '0.25rem',
    color: '#0f172a',
  },
  subtitle: {
    color: '#64748b',
    marginBottom: '2rem',
  },
  error: {
    color: '#dc2626',
    fontSize: '0.9rem',
    marginBottom: '1rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  inputGroup: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  inputIcon: {
    position: 'absolute',
    left: 14,
    width: 20,
    height: 20,
    color: '#94a3b8',
  },
  input: {
    width: '100%',
    padding: '0.75rem 1rem 0.75rem 44px',
    border: '1px solid #e2e8f0',
    borderRadius: 8,
    fontSize: '1rem',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s',
  },
  inputSuccess: { borderColor: '#22c55e' },
  inputError: { borderColor: '#dc2626' },
  status: { position: 'absolute', right: 12, fontSize: '0.8rem', color: '#64748b' },
  statusOk: { position: 'absolute', right: 12, fontSize: '0.8rem', color: '#22c55e' },
  statusErr: { position: 'absolute', right: 12, fontSize: '0.8rem', color: '#dc2626' },
  submit: {
    marginTop: '0.5rem',
    padding: '0.875rem',
    fontSize: '1rem',
  },
  toggle: {
    marginTop: '1.5rem',
    textAlign: 'center',
    color: '#64748b',
    fontSize: '0.9rem',
  },
  toggleBtn: {
    background: 'none',
    border: 'none',
    color: '#0f172a',
    padding: 0,
    cursor: 'pointer',
    fontWeight: 500,
  },
  termsHint: {
    margin: 0,
    fontSize: '0.7rem',
    color: '#64748b',
    lineHeight: 1.4,
  },
  termsLink: {
    color: '#0f172a',
    fontWeight: 500,
    textDecoration: 'underline',
  },
  footerCloser: {
    marginTop: '-2.5rem',
  },
}
