/**
 * Preview password: store only a hash in sessionStorage so the real password
 * is never put in location.state or React state. Key is passed in navigation state.
 */

const STORAGE_PREFIX = 'ruom_preview_pwd_'

async function sha256Hex(text) {
  const enc = new TextEncoder().encode(text)
  const buf = await crypto.subtle.digest('SHA-256', enc)
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/** Store hash of password in sessionStorage; returns one-time key to pass in state. Call before navigate to preview. */
export async function storePreviewPasswordHash(plainPassword) {
  if (!plainPassword || !String(plainPassword).trim()) return null
  const key = crypto.randomUUID()
  const hash = await sha256Hex(String(plainPassword).trim())
  try {
    sessionStorage.setItem(STORAGE_PREFIX + key, hash)
  } catch {
    return null
  }
  return key
}

/** Verify user input against stored hash (constant-time). Returns Promise<boolean>. Use for preview only. */
export async function verifyPreviewPassword(key, inputPassword) {
  if (!key || !inputPassword) return false
  try {
    const stored = sessionStorage.getItem(STORAGE_PREFIX + key)
    if (!stored) return false
    const inputHash = await sha256Hex(String(inputPassword).trim())
    if (stored.length !== inputHash.length) return false
    let diff = 0
    for (let i = 0; i < stored.length; i++) diff |= stored.charCodeAt(i) ^ inputHash.charCodeAt(i)
    return diff === 0
  } catch {
    return false
  }
}

/** Remove stored hash after use. Call when leaving preview or after successful verification. */
export function clearPreviewPassword(key) {
  if (!key) return
  try {
    sessionStorage.removeItem(STORAGE_PREFIX + key)
  } catch {}
}
