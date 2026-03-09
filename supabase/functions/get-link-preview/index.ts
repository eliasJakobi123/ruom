// Fetches a URL and returns og:image, og:title for link preview cards. No auth required.
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function extractMeta(html: string, url: string): { title: string; image: string | null } {
  const head = html.slice(0, 80000)
  const unescape = (s: string) => s.trim().replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').slice(0, 200)

  const ogTitle = head.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i) ||
    head.match(/<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:title["']/i)
  const twitterTitle = head.match(/<meta[^>]+name=["']twitter:title["'][^>]+content=["']([^"']*)["']/i) ||
    head.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']twitter:title["']/i)
  const docTitle = head.match(/<title[^>]*>([^<]*)<\/title>/i)
  const title = unescape(ogTitle?.[1] || twitterTitle?.[1] || docTitle?.[1] || '')

  const ogImage = head.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i) ||
    head.match(/<meta[^>]+content=["']([^"']*)["'][^>]+property=["']og:image["']/i)
  const twitterImage = head.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']*)["']/i) ||
    head.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']twitter:image["']/i)
  let image = (ogImage?.[1] || twitterImage?.[1] || '').trim()
  if (image && image.startsWith('//')) image = `https:${image}`
  if (image && image.startsWith('/')) {
    try {
      const u = new URL(url)
      image = `${u.origin}${image}`
    } catch {}
  }
  return { title, image: image || null }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS })

  try {
    const body = await req.json().catch(() => ({}))
    const url = (body?.url || '').trim()
    if (!url) {
      return new Response(
        JSON.stringify({ error: 'url required' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }
    let href = url
    if (!/^https?:\/\//i.test(href)) href = `https://${href}`
    const parsed = new URL(href)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return new Response(
        JSON.stringify({ error: 'Invalid URL' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    const res = await fetch(href, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
    })
    if (!res.ok) {
      return new Response(
        JSON.stringify({ title: '', image: null }),
        { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }
    const html = await res.text()
    const { title, image } = extractMeta(html, href)
    return new Response(
      JSON.stringify({ title, image }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    )
  } catch (e) {
    console.error('[get-link-preview]', e)
    return new Response(
      JSON.stringify({ title: '', image: null }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    )
  }
})
