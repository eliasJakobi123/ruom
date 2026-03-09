// Uploads video to Bunny Stream. Returns videoId for storage_path format bunny:videoId
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS })

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2')
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    )
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const apiKey = Deno.env.get('BUNNY_API_KEY')
    const libraryId = Deno.env.get('BUNNY_LIBRARY_ID')
    if (!apiKey || !libraryId) {
      return new Response(JSON.stringify({ error: 'Bunny not configured' }), {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const contentType = req.headers.get('Content-Type') || 'video/mp4'
    const contentLength = req.headers.get('Content-Length')
    const body = await req.arrayBuffer()

    // 1. Create video object
    const createRes = await fetch(
      `https://video.bunnycdn.com/library/${libraryId}/videos`,
      {
        method: 'POST',
        headers: {
          'AccessKey': apiKey,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ title: `ruom-${crypto.randomUUID().slice(0, 8)}` }),
      }
    )
    if (!createRes.ok) {
      const errText = await createRes.text()
      console.error('[upload-bunny-video] Create failed:', createRes.status, errText)
      return new Response(
        JSON.stringify({ error: 'Failed to create video', details: errText }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }
    const videoData = await createRes.json()
    const videoId = videoData.guid
    if (!videoId) {
      return new Response(
        JSON.stringify({ error: 'No video ID returned' }),
        { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    // 2. Upload binary
    const uploadRes = await fetch(
      `https://video.bunnycdn.com/library/${libraryId}/videos/${videoId}`,
      {
        method: 'PUT',
        headers: {
          'AccessKey': apiKey,
          'Content-Type': contentType,
          ...(contentLength && { 'Content-Length': contentLength }),
        },
        body,
      }
    )
    if (!uploadRes.ok) {
      const errText = await uploadRes.text()
      console.error('[upload-bunny-video] Upload failed:', uploadRes.status, errText)
      return new Response(
        JSON.stringify({ error: 'Failed to upload video', details: errText }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ videoId, storagePath: `bunny:${videoId}` }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    )
  } catch (e) {
    console.error('[upload-bunny-video]', e)
    return new Response(
      JSON.stringify({ error: 'Failed to upload video' }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    )
  }
})
