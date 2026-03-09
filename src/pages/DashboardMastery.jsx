import { useState, useEffect, useRef } from 'react'
import confetti from 'canvas-confetti'
import { Target, Check, Lock, ArrowRight, HardDrive, Rocket, Zap } from 'lucide-react'
import DashboardLoadingState from '../components/DashboardLoadingState'
import InviteBanner from '../components/InviteBanner'
import VerifySocialPostModal from '../components/VerifySocialPostModal'
import { useMastery } from '../lib/masteryHooks'
import { useToast } from '../context/ToastContext'
import { MASTERY_LEVELS, MASTERY_MAX_GB, getMasteryNotificationTitle } from '../data/masteryOpen'

const COUNT_UP_DURATION_MS = 1000

/** Round to nearest 0.25 so 250MB shows as 0.25, not 0.24. */
function formatEarnedGB(binaryGB) {
  const rounded = Math.round(binaryGB * 4) / 4
  return Number(rounded.toFixed(2))
}

function getLevel(earnedGB) {
  const gb = parseFloat(earnedGB) || 0
  let level = MASTERY_LEVELS[0]
  for (let i = MASTERY_LEVELS.length - 1; i >= 0; i--) {
    if (gb >= MASTERY_LEVELS[i].minGB) {
      level = MASTERY_LEVELS[i]
      break
    }
  }
  const next = MASTERY_LEVELS[MASTERY_LEVELS.indexOf(level) + 1]
  const progressInLevel = next
    ? (gb - level.minGB) / (next.minGB - level.minGB)
    : 1
  const levelIndex = MASTERY_LEVELS.indexOf(level) + 1
  return { ...level, levelIndex, progressInLevel: Math.min(1, Math.max(0, progressInLevel)) }
}

/** Same confetti as ToolPage (and elsewhere in the app). */
function runConfetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  confetti({ particleCount: 35, spread: 60, origin: { y: 0.6 } })
  setTimeout(() => confetti({ particleCount: 18, angle: 60, spread: 45, origin: { x: 0 } }), 120)
  setTimeout(() => confetti({ particleCount: 18, angle: 120, spread: 45, origin: { x: 1 } }), 220)
}

export default function DashboardMastery() {
  const { showToast } = useToast()
  const [verifyModalChallenge, setVerifyModalChallenge] = useState(null)
  const [displayGB, setDisplayGB] = useState(0)
  const prevCompletedIdsRef = useRef(new Set())

  const {
    completedChallenges,
    openChallenges,
    completedCount,
    totalCount,
    progress,
    loading,
    earnedBytes,
    totalRewardBytes,
    refresh,
  } = useMastery()

  const earnedGBBinary = earnedBytes / (1024 * 1024 * 1024)
  const earnedGB = formatEarnedGB(earnedGBBinary)
  const totalGB = totalRewardBytes / (1024 * 1024 * 1024)
  const level = getLevel(earnedGB)
  const levelProgressGlobal = Math.min(1, earnedGB / MASTERY_MAX_GB)

  // Animate display GB toward earnedGB (rounded)
  useEffect(() => {
    const target = earnedGB
    if (displayGB === target) return
    const start = displayGB
    const startTime = performance.now()
    const tick = (now) => {
      const elapsed = now - startTime
      const t = Math.min(1, elapsed / COUNT_UP_DURATION_MS)
      const eased = 1 - (1 - t) * (1 - t)
      setDisplayGB(start + (target - start) * eased)
      if (t < 1) requestAnimationFrame(tick)
    }
    const id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [earnedGB])

  const displayGBFormatted = displayGB.toFixed(2)
  const totalGBFormatted = totalGB.toFixed(1)

  // Detect new completion → confetti only (no overlay, no blue ring)
  useEffect(() => {
    if (loading) return
    const currentIds = new Set(completedChallenges.map((c) => c.id))
    const prev = prevCompletedIdsRef.current
    const isInitialLoad = prev.size === 0
    if (isInitialLoad) {
      prevCompletedIdsRef.current = currentIds
      return
    }
    if (currentIds.size > prev.size) {
      runConfetti()
    }
    prevCompletedIdsRef.current = currentIds
  }, [loading, completedChallenges])

  const handleVerifySuccess = () => {
    refresh()
    showToast(getMasteryNotificationTitle(verifyModalChallenge?.id), 'success')
  }

  return (
    <>
      <header className="dashboard-header mastery-header" style={styles.header}>
        <div>
          <h1 style={styles.title}>Ruom Mastery</h1>
          <p style={styles.subtitle}>Complete challenges, earn storage and share bigger Ruoms.</p>
          <div style={styles.introStrip}>
            <span style={styles.introStep}>
              <Target size={22} style={{ color: 'var(--dash-text-muted)', flexShrink: 0 }} />
              Complete challenges
            </span>
            <ArrowRight size={18} style={{ color: 'var(--dash-text-muted)', flexShrink: 0 }} />
            <span style={styles.introStep}>
              <HardDrive size={22} style={{ color: 'var(--dash-text-muted)', flexShrink: 0 }} />
              Earn storage
            </span>
            <ArrowRight size={18} style={{ color: 'var(--dash-text-muted)', flexShrink: 0 }} />
            <span style={styles.introStep}>
              <Rocket size={22} style={{ color: 'var(--dash-text-muted)', flexShrink: 0 }} />
              Share bigger Ruoms
            </span>
          </div>
        </div>
      </header>

      {/* Level card – prominent at top */}
      <div className="mastery-level-card" style={styles.levelCard}>
        <div style={styles.levelRow}>
          <Zap size={24} style={{ color: 'var(--dash-accent)', flexShrink: 0 }} />
          <span style={styles.levelTitle}>
            Level {level.levelIndex} – {level.name}
          </span>
        </div>
        <div style={styles.levelStats}>
          <span style={styles.levelGB}>
            <span style={styles.levelGBValue}>{displayGBFormatted}</span>
            <span style={styles.levelGBOf}> of {MASTERY_MAX_GB} GB earned</span>
          </span>
          <span style={styles.levelPct}>{Math.round(levelProgressGlobal * 100)}%</span>
        </div>
        <div style={styles.levelBarWrap}>
          <div
            className="mastery-progress-fill mastery-progress-fill--animated"
            style={{
              ...styles.levelBarFill,
              width: `${progress * 100}%`,
            }}
          />
        </div>
      </div>

      <div className="mastery-animate-page" style={styles.card}>
        <div style={styles.progressRow}>
          <span style={styles.statsText}>{completedCount} of {totalCount} completed</span>
          <div style={styles.progressBarWrap}>
            <div
              className="mastery-progress-fill mastery-progress-fill--animated"
              style={{ ...styles.progressBarFill, width: `${progress * 100}%` }}
            />
          </div>
          <span style={styles.gbText}>
            <span style={styles.gbCount}>{displayGBFormatted}</span> GB of {totalGBFormatted} GB earned
          </span>
        </div>

        <h2 style={styles.sectionTitle}>Completed</h2>
        <ul style={styles.list}>
          {loading ? (
            <li style={styles.loadingItem}>
              <DashboardLoadingState type="mastery" compact />
            </li>
          ) : completedChallenges.length === 0 ? (
            <li style={styles.completedItem}>No challenges completed yet.</li>
          ) : (
            completedChallenges.map((item, i) => (
              <li
                key={item.id}
                className="mastery-animate-item"
                style={{ ...styles.completedItem, animationDelay: `${0.05 * (i + 1)}s` }}
              >
                <Check
                  size={16}
                  className="mastery-check-icon"
                  style={{ color: 'var(--mastery-check)', flexShrink: 0 }}
                />
                <span style={styles.completedLabel}>{item.label}</span>
                <span style={styles.reward}>{item.reward}</span>
              </li>
            ))
          )}
        </ul>

        <h2 style={{ ...styles.sectionTitle, marginTop: '1.75rem' }}>Open</h2>
        <div style={styles.openList}>
          {openChallenges.map((item, i) => {
            const isUpNext = i === 0
            return (
              <div
                key={item.id}
                role={item.requiresUrlVerification ? 'button' : undefined}
                tabIndex={item.requiresUrlVerification ? 0 : undefined}
                onClick={item.requiresUrlVerification ? () => setVerifyModalChallenge(item) : undefined}
                onKeyDown={item.requiresUrlVerification ? (e) => e.key === 'Enter' && setVerifyModalChallenge(item) : undefined}
                className="dashboard-mastery-open-card mastery-animate-card"
                style={{
                  ...styles.openCard,
                  ...(item.requiresUrlVerification ? styles.openCardClickable : {}),
                  ...(isUpNext ? styles.openCardUpNext : {}),
                  animationDelay: `${0.08 * (i + 1)}s`,
                }}
              >
                <div style={styles.openCardHeader}>
                  <Lock size={16} style={{ color: 'var(--dash-text-muted)', flexShrink: 0 }} />
                  <span style={styles.openCardTitle}>{item.label}</span>
                  {isUpNext && (
                    <span style={styles.upNextBadge}>Up next</span>
                  )}
                  <span className="dashboard-mastery-open-card-reward" style={styles.reward}>{item.reward}</span>
                </div>
                <p className="open-card-desc" style={styles.openCardDesc}>{item.description}</p>
                {item.requiresUrlVerification && (
                  <p style={styles.openCardHint}>Click to paste your post URL and claim</p>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <VerifySocialPostModal
        isOpen={!!verifyModalChallenge}
        onClose={() => setVerifyModalChallenge(null)}
        challenge={verifyModalChallenge}
        onSuccess={handleVerifySuccess}
      />

      <section style={styles.inviteSection}>
        <InviteBanner size="large" />
      </section>
    </>
  )
}

const styles = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: 700,
    margin: 0,
    color: 'var(--dash-text)',
  },
  subtitle: {
    margin: '0.35rem 0 0',
    fontSize: '0.875rem',
    color: 'var(--dash-text-muted)',
    lineHeight: 1.4,
  },
  introStrip: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.875rem',
    marginTop: '1.5rem',
    flexWrap: 'wrap',
  },
  introStep: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '1rem',
    color: 'var(--dash-text-muted)',
    fontWeight: 500,
  },
  levelCard: {
    padding: '1.25rem 1.5rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 14,
    marginBottom: '1.25rem',
    boxShadow: '0 2px 12px rgba(0, 0, 0, 0.06)',
  },
  levelRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.5rem',
  },
  levelTitle: {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: 'var(--dash-text)',
  },
  levelStats: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: '0.5rem',
    marginBottom: '0.5rem',
  },
  levelGB: {},
  levelGBValue: {
    fontSize: '1.1rem',
    fontWeight: 700,
    color: 'var(--dash-accent)',
  },
  levelGBOf: {
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--dash-text-muted)',
  },
  levelPct: {
    fontSize: '0.875rem',
    fontWeight: 600,
    color: 'var(--dash-text-muted)',
  },
  levelBarWrap: {
    height: 8,
    backgroundColor: 'var(--dash-bg)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  levelBarFill: {
    height: '100%',
    backgroundColor: 'var(--dash-accent)',
    borderRadius: 4,
    transition: 'width 0.6s cubic-bezier(0.34, 1.2, 0.64, 1)',
  },
  card: {
    padding: '1.75rem 1.5rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 14,
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
  },
  progressRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1.5rem',
    paddingBottom: '1.5rem',
    borderBottom: '1px solid var(--dash-border)',
  },
  statsText: {
    fontSize: '0.875rem',
    fontWeight: 500,
    color: 'var(--dash-text-muted)',
    flexShrink: 0,
  },
  progressBarWrap: {
    flex: '1 1 140px',
    minWidth: 80,
    maxWidth: 220,
    height: 6,
    backgroundColor: 'var(--dash-bg)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: 'var(--dash-accent)',
    borderRadius: 3,
    transition: 'width 0.6s cubic-bezier(0.34, 1.2, 0.64, 1)',
  },
  gbText: {
    fontSize: '0.9rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    flexShrink: 0,
  },
  gbCount: {
    color: 'var(--dash-accent)',
  },
  sectionTitle: {
    fontSize: '0.75rem',
    fontWeight: 600,
    color: 'var(--dash-text-muted)',
    margin: '0 0 0.875rem',
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
  },
  list: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  loadingItem: { listStyle: 'none', padding: 0, margin: 0 },
  completedItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.625rem',
    padding: '0.5rem 0',
    fontSize: '0.875rem',
    color: 'var(--dash-text-muted)',
  },
  completedLabel: { flex: 1 },
  reward: {
    fontSize: '0.75rem',
    fontWeight: 600,
    color: 'var(--dash-text-muted)',
  },
  openList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  openCard: {
    padding: '1rem 1.125rem',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    backgroundColor: 'var(--dash-bg)',
    opacity: 0.92,
  },
  openCardUpNext: {
    borderColor: 'var(--dash-accent)',
    borderLeftWidth: 4,
    boxShadow: '0 0 0 1px rgba(58, 134, 255, 0.15)',
    opacity: 1,
  },
  openCardClickable: {
    cursor: 'pointer',
    opacity: 1,
  },
  upNextBadge: {
    fontSize: '0.7rem',
    fontWeight: 600,
    color: 'var(--dash-accent)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginLeft: 'auto',
    marginRight: '0.5rem',
  },
  openCardHint: {
    margin: '0.5rem 0 0 26px',
    fontSize: '0.75rem',
    color: 'var(--dash-accent)',
    fontWeight: 500,
  },
  openCardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.35rem',
  },
  openCardTitle: {
    flex: 1,
    fontWeight: 600,
    fontSize: '0.8125rem',
    color: 'var(--dash-text)',
  },
  openCardDesc: {
    margin: '0 0 0 26px',
    fontSize: '0.8125rem',
    color: 'var(--dash-text-muted)',
    lineHeight: 1.4,
  },
  inviteSection: {
    marginTop: '2.5rem',
  },
}
