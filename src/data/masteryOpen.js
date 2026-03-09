/** Ruom Mastery challenges. rewardBytes: storage in bytes to add on completion. */
export const MASTERY_CHALLENGES = [
  { id: 'first_room', label: 'First Ruom', reward: '+250MB', rewardBytes: 250 * 1024 * 1024, description: 'Create your first Ruom.', requiresUrlVerification: false },
  { id: 'send_it', label: 'Send It', reward: '+500MB', rewardBytes: 500 * 1024 * 1024, description: 'Share your first Ruom to a contact.', requiresUrlVerification: false },
  { id: 'post_x', label: 'Post on X', reward: '+1GB', rewardBytes: 1024 * 1024 * 1024, description: 'Post about Ruom on X with your link.', requiresUrlVerification: true, platform: 'x' },
  { id: 'post_linkedin', label: 'Post on LinkedIn', reward: '+1GB', rewardBytes: 1024 * 1024 * 1024, description: 'Share your experience on LinkedIn.', requiresUrlVerification: true, platform: 'linkedin' },
  { id: 'first_reply', label: 'First Reply', reward: '+500MB', rewardBytes: 500 * 1024 * 1024, description: 'Get a reaction or comment in your Ruom.', requiresUrlVerification: false },
]

/** Level tiers by earned GB. Total from all 5 challenges = 3.25 GB. */
export const MASTERY_LEVELS = [
  { minGB: 0, name: 'Newcomer' },
  { minGB: 0.25, name: 'Sender' },
  { minGB: 0.75, name: 'Creator' },
  { minGB: 1.75, name: 'Pro Sharer' },
  { minGB: 2.75, name: 'Ruom Master' },
]

export const MASTERY_MAX_GB = 3.25

/** Nice English notification title with confetti emoji for inbox/toast. */
export function getMasteryNotificationTitle(challengeId) {
  const titles = {
    first_room: '🎉 First Ruom complete! +250MB',
    send_it: '🎉 Send It done! +500MB',
    post_x: '🎉 Posted on X! +1GB',
    post_linkedin: '🎉 Posted on LinkedIn! +1GB',
    first_reply: '🎉 First reply in your Ruom! +500MB',
  }
  return titles[challengeId] || '🎉 Challenge complete! Storage earned'
}

/** @deprecated Use MASTERY_CHALLENGES */
export const MASTERY_OPEN = MASTERY_CHALLENGES
