// Verify X or LinkedIn post contains ruom.app. Called by authenticated users.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const RUOM_DOMAIN = 'ruom.app'
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function isXUrl(url: string): boolean {
  const u = url.toLowerCase()
  return u.includes('x.com/') || u.includes('twitter.com/')
}

function isLinkedInUrl(url: string): boolean {
  return url.toLowerCase().includes('linkedin.com/')
}

/** Ensure URL has scheme for fetch. */
function normalizeUrl(url: string): string {
  const u = url.trim()
  if (/^https?:\/\//i.test(u)) return u
  return `https://${u}`
}

async function fetchPageContent(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; RuomBot/1.0; +https://ruom.app)',
    },
    redirect: 'follow',
  })
  if (!res.ok) {
    console.log('[verify-social-post] fetchPageContent failed:', res.status, res.statusText, url)
    throw new Error('Could not fetch URL')
  }
  return res.text()
}

async function fetchXoEmbed(url: string): Promise<string> {
  const encoded = encodeURIComponent(url)
  const oembedUrl = `https://publish.twitter.com/oembed?url=${encoded}`
  const res = await fetch(oembedUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RuomBot/1.0)' },
  })
  if (!res.ok) {
    const text = await res.text()
    console.log('[verify-social-post] fetchXoEmbed failed:', res.status, res.statusText, 'body:', text?.substring(0, 200))
    throw new Error('Could not fetch tweet')
  }
  const json = await res.json()
  const combined = (json.html || '') + (json.author_name || '') + (json.author_url || '') + (json.text || '') + (json.description || '')
  return combined + JSON.stringify(json)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  console.log('[verify-social-post] Request:', req.method, 'Auth header present:', !!req.headers.get('Authorization'))

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      console.log('[verify-social-post] Rejected: no Authorization header')
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    )

    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      console.log('[verify-social-post] Auth failed:', userError?.message ?? 'no user', 'code:', userError?.code)
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }
    console.log('[verify-social-post] User:', user.id)

    const body = await req.json()
    const { url, challengeId } = body as { url?: string; challengeId?: string }
    console.log('[verify-social-post] Body:', { url: url?.substring?.(0, 80), challengeId })

    if (!url || typeof url !== 'string') {
      console.log('[verify-social-post] Rejected: URL missing or not string')
      return new Response(
        JSON.stringify({ error: 'URL required' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    if (challengeId !== 'post_x' && challengeId !== 'post_linkedin') {
      console.log('[verify-social-post] Rejected: invalid challengeId', challengeId)
      return new Response(
        JSON.stringify({ error: 'Invalid challenge' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    if (challengeId === 'post_x' && !isXUrl(url)) {
      console.log('[verify-social-post] Rejected: URL is not X/Twitter', url)
      return new Response(
        JSON.stringify({ error: 'Please provide a valid X/Twitter post URL' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    if (challengeId === 'post_linkedin' && !isLinkedInUrl(url)) {
      console.log('[verify-social-post] Rejected: URL is not LinkedIn', url)
      return new Response(
        JSON.stringify({ error: 'Please provide a valid LinkedIn post URL' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    const normalizedUrl = normalizeUrl(url)
    console.log('[verify-social-post] Normalized URL:', normalizedUrl)

    let content: string
    if (challengeId === 'post_x') {
      try {
        console.log('[verify-social-post] Fetching X oEmbed for', normalizedUrl)
        content = await fetchXoEmbed(normalizedUrl)
        console.log('[verify-social-post] X oEmbed response length:', content?.length ?? 0, 'preview:', content?.substring(0, 150))
      } catch (oembedErr) {
        console.log('[verify-social-post] X oEmbed failed, trying page fetch:', (oembedErr as Error)?.message)
        content = await fetchPageContent(normalizedUrl)
        console.log('[verify-social-post] Page fetch length:', content?.length ?? 0, 'preview:', content?.substring(0, 150))
      }
    } else {
      console.log('[verify-social-post] Fetching page content for', normalizedUrl)
      content = await fetchPageContent(normalizedUrl)
      console.log('[verify-social-post] Page content length:', content?.length ?? 0, 'preview:', content?.substring(0, 150))
    }

    const hasRuom = content.toLowerCase().includes(RUOM_DOMAIN)
    console.log('[verify-social-post] Contains ruom.app:', hasRuom, 'content length:', content?.length ?? 0)
    if (!hasRuom) {
      console.log('[verify-social-post] Verification failed: ruom.app not found in content')
      return new Response(
        JSON.stringify({
          error: "We couldn't verify your post. Make sure ruom.app is in your post.",
        }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    console.log('[verify-social-post] Calling RPC complete_mastery_social_post', { user_id: user.id, challenge_id: challengeId })
    const { data: rpcData, error: rpcError } = await supabase.rpc('complete_mastery_social_post', {
      p_user_id: user.id,
      p_challenge_id: challengeId,
    })

    if (rpcError || (rpcData && typeof rpcData === 'object' && 'error' in rpcData)) {
      const errMsg = rpcError?.message || (rpcData as { error?: string })?.error || 'Failed to complete challenge'
      console.log('[verify-social-post] RPC error:', rpcError?.message, 'rpcData:', JSON.stringify(rpcData))
      return new Response(
        JSON.stringify({ error: errMsg }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    console.log('[verify-social-post] Success:', challengeId, 'for user', user.id)
    return new Response(
      JSON.stringify({ success: true, message: 'Challenge completed!' }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    )
  } catch (e) {
    console.error('[verify-social-post] Exception:', e?.message ?? e, (e as Error)?.stack)
    return new Response(
      JSON.stringify({
        error: "We couldn't verify your post. Make sure ruom.app is in your post.",
      }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    )
  }
})
