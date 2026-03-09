/**
 * Storage service: R2 for files/images, Bunny Stream for videos.
 * Replaces Supabase Storage.
 */
import { supabase } from './supabase'

const R2_PUBLIC_URL = (import.meta.env.VITE_R2_PUBLIC_URL || '').trim()
if (import.meta.env.DEV && R2_PUBLIC_URL && /replace|placeholder|your_r2|XXXX/i.test(R2_PUBLIC_URL)) {
  console.warn('[storageService] VITE_R2_PUBLIC_URL contains a placeholder. Put the real R2.dev URL in .env.local.')
}
const BUNNY_PULL_ZONE = import.meta.env.VITE_BUNNY_PULL_ZONE_URL || ''

const VIDEO_TYPES = /^video\//i
const VIDEO_EXTENSIONS = /\.(mp4|webm|mov|avi|mkv)(\?|$)/i

function isVideo(file) {
  const type = (file.type || '').toLowerCase()
  if (VIDEO_TYPES.test(type)) return true
  const name = file.name || file.file_name || ''
  return VIDEO_EXTENSIONS.test(name)
}

/** Get presigned R2 URL and upload file. Returns storage_path for R2. */
async function uploadToR2(file, path, contentType) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Not logged in')

  const { data, error } = await supabase.functions.invoke('get-r2-upload-url', {
    body: { path, contentType: contentType || file.type || 'application/octet-stream' },
    headers: { Authorization: `Bearer ${session.access_token}` },
  })

  if (error) {
    const msg = error.context && typeof error.context?.json === 'function'
      ? (await error.context.json().catch(() => ({})))?.error || error.message
      : error.message
    throw new Error(msg || 'Failed to get upload URL')
  }
  if (data?.error) throw new Error(data.error)

  const { uploadUrl } = data
  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    body: file,
    headers: {
      'Content-Type': contentType || file.type || 'application/octet-stream',
    },
  })
  if (!putRes.ok) throw new Error('Upload failed')
  return path
}

/** Upload video to Bunny Stream. Returns storage_path (bunny:videoId). */
async function uploadToBunny(file) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Not logged in')

  const { data, error } = await supabase.functions.invoke('upload-bunny-video', {
    body: file,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': file.type || 'video/mp4',
    },
  })

  if (error) {
    const msg = error.context && typeof error.context?.json === 'function'
      ? (await error.context.json().catch(() => ({})))?.error || error.message
      : error.message
    throw new Error(msg || 'Failed to upload video')
  }
  if (data?.error) throw new Error(data.error)
  return data.storagePath
}

/**
 * Upload logo. Returns public URL.
 */
export async function uploadLogo(file, ruomId, userId) {
  if (!file || !userId) throw new Error('File and user required')
  const ext = (file.name || '').split('.').pop() || 'png'
  const path = ruomId
    ? `logos/${ruomId}/${crypto.randomUUID()}.${ext}`
    : `logos/temp/${userId}/${crypto.randomUUID()}.${ext}`

  await uploadToR2(file, path, file.type || 'image/png')
  return `${R2_PUBLIC_URL.replace(/\/$/, '')}/${path}`
}

/**
 * Upload user avatar. Returns public URL.
 */
export async function uploadAvatar(file, userId) {
  if (!file || !userId) throw new Error('File and user required')
  const ext = (file.name || '').split('.').pop() || 'png'
  const path = `avatars/${userId}/${crypto.randomUUID()}.${ext}`
  await uploadToR2(file, path, file.type || 'image/png')
  return `${R2_PUBLIC_URL.replace(/\/$/, '')}/${path}`
}

/**
 * Upload Ruom file (image, PDF, etc.) or video.
 * Returns storage_path (R2 path or bunny:videoId).
 */
export async function uploadFile(file, ruomId) {
  if (!(file instanceof globalThis.File)) return null
  const ext = (file.name || '').split('.').pop() || 'bin'

  if (isVideo(file)) {
    return uploadToBunny(file)
  }

  const path = `files/${ruomId}/${crypto.randomUUID()}.${ext}`
  return uploadToR2(file, path, file.type || 'application/octet-stream')
}

/**
 * Get public URL for storage_path.
 * Handles R2 paths, bunny:videoId, and link URLs (https://...).
 */
export function getFileUrl(storagePath) {
  if (!storagePath) return null
  if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) return storagePath
  if (storagePath.startsWith('bunny:')) {
    const videoId = storagePath.slice(6)
    const base = BUNNY_PULL_ZONE.replace(/\/$/, '')
    return `${base}/${videoId}/playlist.m3u8`
  }
  const base = R2_PUBLIC_URL.replace(/\/$/, '')
  return `${base}/${storagePath}`
}
