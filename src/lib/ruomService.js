import { supabase } from './supabase'
import { uploadLogo, uploadFile, getFileUrl } from './storageService'

/** Upload logo to R2 and return public URL. Persists the logo for the Ruom. */
export async function uploadRuomLogo(file, ruomId, userId) {
  return uploadLogo(file, ruomId, userId)
}

/** Upload ruom file to R2 or Bunny (videos). Returns storage_path. */
async function uploadRuomFile(file, ruomId) {
  return uploadFile(file, ruomId)
}

/** Get public URL for a ruom file storage path (R2 or Bunny). */
export function getRuomFileUrl(storagePath) {
  return getFileUrl(storagePath)
}

function generateSlug() {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 12)
}

export async function createRuom(ownerId, data) {
  let slug = generateSlug()
  let attempts = 0
  const maxAttempts = 5

  while (attempts < maxAttempts) {
    const { data: ruom, error: ruomErr } = await supabase
      .from('ruoms')
      .insert({
        slug,
        owner_id: ownerId,
        title: data.title || '',
        message: data.message || '',
        user_logo_url: data.userLogo || null,
        cover_gradient: data.coverGradient || null,
        ask_for_name: data.askForName || false,
        download_content_allowed: data.downloadContentAllowed ?? true,
      })
      .select()
      .single()

    if (ruomErr?.code === '23505') {
      slug = generateSlug()
      attempts++
      continue
    }
    if (ruomErr) throw ruomErr
    if (!ruom) throw new Error('Could not create Ruom')

    if (data.ruomPassword && String(data.ruomPassword).trim()) {
      await setRuomPassword(ruom.id, String(data.ruomPassword).trim())
    }

    const spaces = data.spaces || []
    for (let i = 0; i < spaces.length; i++) {
      const s = spaces[i]
      const { data: space, error: spaceErr } = await supabase
        .from('ruom_spaces')
        .insert({
          ruom_id: ruom.id,
          name: s.name || 'Untitled',
          border_color: (s.borderColor ?? s.border_color) || '#000000',
          sort_order: i,
        })
        .select()
        .single()
      if (spaceErr) throw spaceErr

      const spaceFiles = s.files || []
      for (let j = 0; j < spaceFiles.length; j++) {
        const f = spaceFiles[j]
        const fileName = typeof f === 'object' && f?.name != null ? f.name : String(f)
        const fileType = typeof f === 'object' && f?.type != null ? f.type : null
        const fileSize = typeof f === 'object' && f?.size != null ? f.size : 0
        let storagePath = typeof f === 'object' ? f.storage_path ?? null : null
        if (f instanceof globalThis.File) {
          storagePath = await uploadRuomFile(f, ruom.id)
        }
        const { error: fileErr } = await supabase.from('ruom_files').insert({
          ruom_id: ruom.id,
          space_id: space.id,
          file_name: fileName || 'file',
          file_type: fileType,
          file_size: fileSize,
          storage_path: storagePath,
          sort_order: j,
        })
        if (fileErr) throw fileErr
      }
    }

    const rootFiles = data.rootFiles || []
    for (let j = 0; j < rootFiles.length; j++) {
      const f = rootFiles[j]
      const fileName = typeof f === 'object' && f?.name != null ? f.name : String(f)
      const fileType = typeof f === 'object' && f?.type != null ? f.type : null
      const fileSize = typeof f === 'object' && f?.size != null ? f.size : 0
      let storagePath = typeof f === 'object' ? f.storage_path ?? null : null
      if (f instanceof globalThis.File) {
        storagePath = await uploadRuomFile(f, ruom.id)
      }
      const { error: fileErr } = await supabase.from('ruom_files').insert({
        ruom_id: ruom.id,
        space_id: null,
        file_name: fileName || 'file',
        file_type: fileType,
        file_size: fileSize,
        storage_path: storagePath,
        sort_order: j,
      })
      if (fileErr) throw fileErr
    }

    return { ruom, slug }
  }

  throw new Error('Slug conflict, please try again')
}

export async function sendRuomToContacts(ruomId, recipientIds, senderId) {
  const unique = [...new Set(recipientIds)]
  let sent = 0
  for (const rid of unique) {
    const { error } = await supabase.from('inbox_items').insert({
      ruom_id: ruomId,
      recipient_id: rid,
      sender_id: senderId,
    })
    if (!error) sent++
    else if (error.code !== '23505') throw error
  }
  return { sent, total: unique.length }
}

/** Track a view. Returns { view } with id for later leave-tracking. */
export async function trackRuomView(ruomId, viewerId = null, spaceId = null, fileId = null, visitorName = null) {
  const { data, error } = await supabase
    .from('ruom_views')
    .insert({
      ruom_id: ruomId,
      viewer_id: viewerId,
      space_id: spaceId,
      file_id: fileId,
      visitor_name: visitorName || null,
    })
    .select('id')
    .single()
  if (error) return { view: null }
  return { view: data }
}

/** Send heartbeat: update active_seconds for open view (only when left_at is null). */
export async function trackRuomViewHeartbeat(viewId, activeSeconds) {
  if (!viewId || activeSeconds == null) return
  await supabase
    .from('ruom_views')
    .update({ active_seconds: Math.max(0, Math.floor(activeSeconds)) })
    .eq('id', viewId)
    .is('left_at', null)
}

/** Set left_at when visitor leaves; optionally set final active_seconds for accurate dwell. */
export async function trackRuomViewLeave(viewId, activeSeconds = null) {
  if (!viewId) return
  const payload = { left_at: new Date().toISOString() }
  if (activeSeconds != null) payload.active_seconds = Math.max(0, Math.floor(activeSeconds))
  await supabase.from('ruom_views').update(payload).eq('id', viewId)
}

/** Record that visitor opened a space (for analytics "Opened files & spaces"). */
export async function trackRuomViewSpace(viewId, spaceId) {
  if (!viewId || !spaceId) return
  await supabase.rpc('append_viewed_space', { p_view_id: viewId, p_space_id: spaceId })
}

/** Record that visitor opened a file (for analytics "Opened files & spaces"). */
export async function trackRuomViewFile(viewId, fileId) {
  if (!viewId || !fileId) return
  await supabase.rpc('append_viewed_file', { p_view_id: viewId, p_file_id: fileId })
}

// ============ INVITE & MEMBER MANAGEMENT ============

export const RUOM_ROLES = Object.freeze({
  owner: { label: 'Owner', description: 'Full control, can delete Ruom', level: 4 },
  admin: { label: 'Admin', description: 'Manage members & settings', level: 3 },
  editor: { label: 'Editor', description: 'Edit content & share', level: 2 },
  viewer: { label: 'Viewer', description: 'Read-only access', level: 1 },
})

/** Invite user by username. Returns { invite, error } */
export async function inviteUserToRuom(ruomId, inviterId, inviteeUsername, role = 'editor', message = null) {
  const username = String(inviteeUsername || '').trim().replace(/^@/, '').toLowerCase()
  if (!username) return { error: 'Username required' }
  if (!['admin', 'editor', 'viewer'].includes(role)) return { error: 'Invalid role' }

  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('id')
    .ilike('username', username)
    .single()

  if (profileErr || !profile) return { error: 'User not found' }
  const inviteeId = profile.id
  if (inviteeId === inviterId) return { error: "You can't invite yourself" }

  const { data: invite, error } = await supabase
    .from('ruom_invites')
    .upsert(
      {
        ruom_id: ruomId,
        invitee_user_id: inviteeId,
        role,
        invited_by: inviterId,
        status: 'pending',
        message: message || null,
        expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'ruom_id,invitee_user_id', ignoreDuplicates: false }
    )
    .select()
    .single()

  if (error) {
    if (error.code === '23505') return { error: 'Invite already sent' }
    return { error: error.message }
  }
  const { data: ruom } = await supabase.from('ruoms').select('slug').eq('id', ruomId).single()
  if (invite && ruom?.slug) {
    await supabase.rpc('insert_notification', {
      p_user_id: inviteeId,
      p_type: 'invitation',
      p_ruom_id: ruomId,
      p_comment_id: null,
      p_sender_id: inviterId,
      p_payload: { slug: ruom.slug },
    })
  }
  return { invite }
}

/** Accept invite. Returns { member, error } */
export async function acceptInvite(inviteId, userId) {
  const { data, error } = await supabase.rpc('accept_invite', { p_invite_id: inviteId })
  if (error) return { error: error.message }
  if (data?.error) return { error: data.error }
  return { member: data?.member ?? null }
}

/** Decline invite */
export async function declineInvite(inviteId, userId) {
  const { error } = await supabase
    .from('ruom_invites')
    .update({ status: 'declined', updated_at: new Date().toISOString() })
    .eq('id', inviteId)
    .eq('invitee_user_id', userId)
    .eq('status', 'pending')
  return { error: error?.message }
}

/** Revoke invite (admin/owner only) */
export async function revokeInvite(inviteId, ruomId, actorId) {
  const { error } = await supabase
    .from('ruom_invites')
    .update({ status: 'revoked', updated_at: new Date().toISOString() })
    .eq('id', inviteId)
    .eq('ruom_id', ruomId)
  return { error: error?.message }
}

/** Change member role. Admin can set editor/viewer; owner can set any role except demote self. */
export async function changeMemberRole(ruomId, memberUserId, newRole, actorId) {
  if (!['admin', 'editor', 'viewer'].includes(newRole)) return { error: 'Invalid role' }

  const { data: ruom } = await supabase.from('ruoms').select('owner_id').eq('id', ruomId).single()
  if (!ruom) return { error: 'Ruom not found' }

  const isOwner = ruom.owner_id === actorId
  const isChangingSelf = memberUserId === actorId

  if (memberUserId === ruom.owner_id) return { error: "Can't change owner role" }
  if (isChangingSelf && !isOwner) return { error: "Only owner can change your role" }
  if (!isOwner) return { error: 'Only owner can change roles' }

  const { data: member, error } = await supabase
    .from('ruom_members')
    .update({ role: newRole })
    .eq('ruom_id', ruomId)
    .eq('user_id', memberUserId)
    .select()
    .single()

  return { member, error: error?.message }
}

/** Remove member. Owner/admin only. Cannot remove owner. */
export async function removeMember(ruomId, memberUserId, actorId) {
  const { data: ruom } = await supabase.from('ruoms').select('owner_id').eq('id', ruomId).single()
  if (!ruom) return { error: 'Ruom not found' }
  if (memberUserId === ruom.owner_id) return { error: "Can't remove owner" }

  const { error } = await supabase
    .from('ruom_members')
    .delete()
    .eq('ruom_id', ruomId)
    .eq('user_id', memberUserId)
  return { error: error?.message }
}

/** Get members with profiles */
export async function getRuomMembers(ruomId) {
  const { data: ruom } = await supabase.from('ruoms').select('owner_id').eq('id', ruomId).single()
  if (!ruom) return []

  const { data: members } = await supabase.from('ruom_members').select('*').eq('ruom_id', ruomId)
  const userIds = [...new Set([ruom.owner_id, ...(members || []).map((m) => m.user_id)])]
  const { data: profiles } = await supabase.from('profiles').select('id, username, full_name, avatar_url').in('id', userIds)
  const profileMap = Object.fromEntries((profiles || []).map((p) => [p.id, p]))

  const ownerEntry = {
    user_id: ruom.owner_id,
    role: 'owner',
    profiles: profileMap[ruom.owner_id] || null,
    invited_by: null,
    joined_at: null,
  }
  const others = (members || [])
    .filter((m) => m.user_id !== ruom.owner_id)
    .map((m) => ({ ...m, profiles: profileMap[m.user_id] || null }))
  return [ownerEntry, ...others]
}

/** Get pending invites for a ruom */
export async function getRuomInvites(ruomId) {
  const { data: invites } = await supabase
    .from('ruom_invites')
    .select('*')
    .eq('ruom_id', ruomId)
    .eq('status', 'pending')

  if (!invites?.length) return []
  const inviterIds = invites.map((i) => i.invited_by)
  const inviteeIds = invites.map((i) => i.invitee_user_id)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, username, full_name, avatar_url')
    .in('id', [...new Set([...inviterIds, ...inviteeIds])])
  const profileMap = Object.fromEntries((profiles || []).map((p) => [p.id, p]))

  return invites.map((inv) => ({
    ...inv,
    inviter: profileMap[inv.invited_by] || null,
    invitee: profileMap[inv.invitee_user_id] || null,
  }))
}

/** Get current user's role in a ruom: 'owner' | 'admin' | 'editor' | 'viewer' | null */
export async function getRuomRole(ruomId, userId) {
  if (!ruomId || !userId) return null
  const { data: ruom, error: ruomErr } = await supabase
    .from('ruoms')
    .select('owner_id')
    .eq('id', ruomId)
    .single()
  if (ruomErr || !ruom) return null
  if (ruom.owner_id === userId) return 'owner'
  const { data: member } = await supabase
    .from('ruom_members')
    .select('role')
    .eq('ruom_id', ruomId)
    .eq('user_id', userId)
    .maybeSingle()
  return member?.role ?? null
}

/** Get roles for multiple ruoms (owner or member). Returns { [ruomId]: role } */
export async function getRuomRoles(ruomIds, userId) {
  if (!userId || !ruomIds?.length) return {}
  const unique = [...new Set(ruomIds)]
  const { data: ruoms } = await supabase
    .from('ruoms')
    .select('id, owner_id')
    .in('id', unique)
  const { data: members } = await supabase
    .from('ruom_members')
    .select('ruom_id, role')
    .in('ruom_id', unique)
    .eq('user_id', userId)
  const memberMap = Object.fromEntries((members || []).map((m) => [m.ruom_id, m.role]))
  const result = {}
  ;(ruoms || []).forEach((r) => {
    if (r.owner_id === userId) result[r.id] = 'owner'
    else if (memberMap[r.id]) result[r.id] = memberMap[r.id]
  })
  return result
}

/** Update existing ruom (owner/admin/editor). Replaces spaces and files. Slug is never updated so the share link stays the same. */
export async function updateRuom(ruomId, userId, data) {
  const role = await getRuomRole(ruomId, userId)
  if (!['owner', 'admin', 'editor'].includes(role)) throw new Error('No permission to edit this Ruom')

  const updatePayload = {
    title: data.title ?? '',
    message: data.message ?? '',
    user_logo_url: data.userLogo ?? null,
    ask_for_name: data.askForName ?? false,
    download_content_allowed: data.downloadContentAllowed ?? true,
    updated_at: new Date().toISOString(),
  }
  if (data.coverGradient !== undefined) updatePayload.cover_gradient = data.coverGradient
  const { error: ruomErr } = await supabase.from('ruoms').update(updatePayload).eq('id', ruomId)
  if (ruomErr) throw ruomErr

  if (data.ruomPassword !== undefined) {
    await setRuomPassword(ruomId, data.ruomPassword ? String(data.ruomPassword).trim() : null)
  }

  await supabase.from('ruom_files').delete().eq('ruom_id', ruomId)
  await supabase.from('ruom_spaces').delete().eq('ruom_id', ruomId)

  const spaces = data.spaces || []
  for (let i = 0; i < spaces.length; i++) {
    const s = spaces[i]
    const { data: space, error: spaceErr } = await supabase
      .from('ruom_spaces')
      .insert({
        ruom_id: ruomId,
        name: s.name || 'Untitled',
        border_color: (s.borderColor ?? s.border_color) || '#000000',
        sort_order: i,
      })
      .select()
      .single()
    if (spaceErr) throw spaceErr
    const spaceFiles = s.files || []
    for (let j = 0; j < spaceFiles.length; j++) {
      const f = spaceFiles[j]
      const fileName = typeof f === 'object' && f?.name != null ? f.name : (f?.file_name ?? String(f))
      const fileType = typeof f === 'object' && f?.type != null ? f.type : (f?.file_type ?? null)
      const fileSize = typeof f === 'object' && f?.size != null ? f.size : (f?.file_size ?? 0)
      let storagePath = typeof f === 'object' ? f.storage_path ?? null : null
      if (f instanceof globalThis.File) {
        storagePath = await uploadRuomFile(f, ruomId)
      }
      await supabase.from('ruom_files').insert({
        ruom_id: ruomId,
        space_id: space.id,
        file_name: fileName || 'file',
        file_type: fileType,
        file_size: fileSize,
        storage_path: storagePath,
        sort_order: j,
      })
    }
  }
  const rootFiles = data.rootFiles || []
  for (let j = 0; j < rootFiles.length; j++) {
    const f = rootFiles[j]
    const fileName = typeof f === 'object' && f?.name != null ? f.name : (f?.file_name ?? String(f))
    const fileType = typeof f === 'object' && f?.type != null ? f.type : (f?.file_type ?? null)
    const fileSize = typeof f === 'object' && f?.size != null ? f.size : (f?.file_size ?? 0)
    let storagePath = typeof f === 'object' ? f.storage_path ?? null : null
    if (f instanceof globalThis.File) {
      storagePath = await uploadRuomFile(f, ruomId)
    }
    await supabase.from('ruom_files').insert({
      ruom_id: ruomId,
      space_id: null,
      file_name: fileName || 'file',
      file_type: fileType,
      file_size: fileSize,
      storage_path: storagePath,
      sort_order: j,
    })
  }
  const { data: ruom } = await supabase.from('ruoms').select('slug').eq('id', ruomId).single()
  return { slug: ruom?.slug }
}

/** Verify visitor password via backend (password never exposed to client). */
export async function verifyRuomPassword(slug, inputPassword) {
  const { data, error } = await supabase.rpc('verify_ruom_password', {
    ruom_slug: slug,
    input_password: inputPassword ?? '',
  })
  if (error) return false
  return data === true
}

/** Set or clear ruom password (owner/admin/editor). Stored as hash only. */
export async function setRuomPassword(ruomId, newPassword) {
  const { error } = await supabase.rpc('set_ruom_password', {
    ruom_id: ruomId,
    new_password: newPassword ?? null,
  })
  if (error) throw error
}

/** Delete Ruom (owner only). Removes files from R2/Bunny via edge function, then deletes ruom in Supabase (cascade removes spaces, files, members, invites, etc.). */
export async function deleteRuom(ruomId, userId) {
  const role = await getRuomRole(ruomId, userId)
  if (role !== 'owner') throw new Error('Only the owner can delete this Ruom')

  const { data: files, error: filesErr } = await supabase
    .from('ruom_files')
    .select('storage_path')
    .eq('ruom_id', ruomId)
  if (filesErr) throw filesErr

  const storagePaths = (files || []).map((f) => f.storage_path).filter(Boolean)
  if (storagePaths.length > 0) {
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.access_token) {
      await supabase.functions.invoke('delete-ruom-storage', {
        body: { storagePaths },
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
    }
  }

  const { error: deleteErr } = await supabase.from('ruoms').delete().eq('id', ruomId).eq('owner_id', userId)
  if (deleteErr) throw deleteErr
}

/** Load ruom by slug for editing (spaces + files in editor shape). Does not return password. */
export async function getRuomBySlugForEdit(slug, userId) {
  const { data: ruom, error: ruomErr } = await supabase
    .from('ruoms')
    .select('id, slug, owner_id, title, message, user_logo_url, cover_gradient, ask_for_name, download_content_allowed, created_at, updated_at, has_password')
    .eq('slug', slug)
    .single()
  if (ruomErr || !ruom) return { error: 'Ruom not found' }
  const role = await getRuomRole(ruom.id, userId)
  if (!['owner', 'admin', 'editor'].includes(role)) return { error: 'No permission to edit' }

  const { data: spacesData } = await supabase
    .from('ruom_spaces')
    .select('*')
    .eq('ruom_id', ruom.id)
    .order('sort_order')
  const { data: filesData } = await supabase
    .from('ruom_files')
    .select('*')
    .eq('ruom_id', ruom.id)
    .order('sort_order')

  const spaces = (spacesData || []).map((s) => ({
    id: s.id,
    name: s.name,
    borderColor: s.border_color || '#000000',
    files: (filesData || [])
      .filter((f) => f.space_id === s.id)
      .map((f) => ({ id: f.id, name: f.file_name, type: f.file_type, file_name: f.file_name, file_type: f.file_type, storage_path: f.storage_path })),
  }))
  const rootFiles = (filesData || [])
    .filter((f) => !f.space_id)
    .map((f) => ({ id: f.id, name: f.file_name, type: f.file_type, file_name: f.file_name, file_type: f.file_type, storage_path: f.storage_path }))

  return {
    ruom,
    spaces,
    rootFiles,
    title: ruom.title || '',
    message: ruom.message || '',
    userLogo: ruom.user_logo_url || null,
    coverGradient: ruom.cover_gradient || null,
    hasPassword: !!ruom.has_password,
    askForName: !!ruom.ask_for_name,
    downloadContentAllowed: ruom.download_content_allowed !== false,
  }
}
export async function getMyInvites(userId) {
  const { data: invites } = await supabase
    .from('ruom_invites')
    .select('*')
    .eq('invitee_user_id', userId)
    .eq('status', 'pending')

  if (!invites?.length) return []
  const ruomIds = invites.map((i) => i.ruom_id)
  const inviterIds = invites.map((i) => i.invited_by)
  const { data: ruoms } = await supabase.from('ruoms').select('id, slug, title, user_logo_url').in('id', ruomIds)
  const { data: profiles } = await supabase.from('profiles').select('id, username, full_name, avatar_url').in('id', inviterIds)
  const ruomMap = Object.fromEntries((ruoms || []).map((r) => [r.id, r]))
  const profileMap = Object.fromEntries((profiles || []).map((p) => [p.id, p]))

  return invites.map((inv) => ({
    ...inv,
    ruoms: ruomMap[inv.ruom_id] || null,
    inviter: profileMap[inv.invited_by] || null,
  }))
}
