// Deletes Ruom files from R2 and Bunny Stream when a Ruom is deleted.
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

    const body = await req.json().catch(() => ({}))
    const storagePaths = Array.isArray(body?.storagePaths) ? body.storagePaths as string[] : []
    const r2Paths: string[] = []
    const bunnyVideoIds: string[] = []

    for (const p of storagePaths) {
      if (typeof p !== 'string') continue
      if (p.startsWith('bunny:')) {
        bunnyVideoIds.push(p.slice(6))
      } else if (!p.startsWith('http://') && !p.startsWith('https://')) {
        r2Paths.push(p.startsWith('/') ? p.slice(1) : p)
      }
    }

    const accountId = Deno.env.get('R2_ACCOUNT_ID')
    const accessKeyId = Deno.env.get('R2_ACCESS_KEY_ID')
    const secretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY')
    const bucket = Deno.env.get('R2_BUCKET') ?? 'ruom-files'

    if (r2Paths.length > 0 && accountId && accessKeyId && secretAccessKey) {
      const { S3Client, DeleteObjectCommand } = await import('https://esm.sh/@aws-sdk/client-s3@3')
      const s3 = new S3Client({
        region: 'auto',
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: { accessKeyId, secretAccessKey },
      })
      for (const key of r2Paths) {
        try {
          await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
        } catch (e) {
          console.error('[delete-ruom-storage] R2 delete failed:', key, e)
        }
      }
    }

    const apiKey = Deno.env.get('BUNNY_API_KEY')
    const libraryId = Deno.env.get('BUNNY_LIBRARY_ID')
    if (bunnyVideoIds.length > 0 && apiKey && libraryId) {
      for (const videoId of bunnyVideoIds) {
        try {
          const delRes = await fetch(
            `https://video.bunnycdn.com/library/${libraryId}/videos/${videoId}`,
            { method: 'DELETE', headers: { AccessKey: apiKey } }
          )
          if (!delRes.ok) console.error('[delete-ruom-storage] Bunny delete failed:', videoId, delRes.status)
        } catch (e) {
          console.error('[delete-ruom-storage] Bunny delete failed:', videoId, e)
        }
      }
    }

    return new Response(
      JSON.stringify({ ok: true }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    )
  } catch (e) {
    console.error('[delete-ruom-storage]', e)
    return new Response(
      JSON.stringify({ error: 'Failed to delete storage' }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    )
  }
})
