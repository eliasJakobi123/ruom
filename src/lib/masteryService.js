import { supabase } from './supabase'

/**
 * Verify X or LinkedIn post URL and complete the challenge if ruom.app is in the post.
 * Uses supabase.functions.invoke for correct URL and auth handling.
 * @param {string} url - Post URL (e.g. x.com/username/status/123)
 * @param {'post_x'|'post_linkedin'} challengeId
 * @returns {{ success: boolean, error?: string }}
 */
export async function verifySocialPost(url, challengeId) {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession()
  if (sessionError || !session) throw new Error('Session expired. Please log in again.')

  // Refresh session before invoke to avoid 401 from expired token
  const { data: { session: refreshed } } = await supabase.auth.refreshSession()
  if (!refreshed) throw new Error('Session expired. Please log in again.')

  const normalizedUrl = String(url || '').trim()
  if (!normalizedUrl) throw new Error('Please paste your post URL')

  const { data, error } = await supabase.functions.invoke('verify-social-post', {
    body: { url: normalizedUrl, challengeId },
    headers: {
      Authorization: `Bearer ${refreshed.access_token}`,
    },
  })

  if (error) {
    let msg = error.message
    if (error.context && typeof error.context?.json === 'function') {
      try {
        const body = await error.context.json()
        if (body?.error) msg = body.error
      } catch (_) {}
    }
    // 401 = Unauthorized
    if (typeof error.context?.status === 'number' && error.context.status === 401) {
      msg = 'Session expired. Please log in again.'
    }
    throw new Error(msg)
  }
  if (data?.error) throw new Error(data.error)
  return { success: true }
}
