import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabase'
import { useAuth } from '../context/AuthContext'
import { getRuomRoles } from './ruomService'

export function useUserSettings() {
  const { user } = useAuth()
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setSettings(null)
      setLoading(false)
      return
    }
    supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(async ({ data, error }) => {
        if (error) {
          setSettings(null)
          setLoading(false)
          return
        }
        if (data) {
          setSettings(data)
          setLoading(false)
          return
        }
        // No row yet (e.g. user created before trigger existed): create defaults
        const { data: inserted, error: insertErr } = await supabase
          .from('user_settings')
          .insert({ user_id: user.id })
          .select()
          .single()
        setSettings(insertErr ? null : inserted)
        setLoading(false)
      })
  }, [user?.id])

  const updateSettings = useCallback(async (updates) => {
    if (!user) throw new Error('Not logged in')
    const payload = { ...updates, updated_at: new Date().toISOString() }
    const { data, error } = await supabase
      .from('user_settings')
      .update(payload)
      .eq('user_id', user.id)
      .select()
      .single()
    if (error) {
      if (error.code === 'PGRST116') {
        const { data: inserted, error: insertErr } = await supabase
          .from('user_settings')
          .insert({ user_id: user.id, ...updates })
          .select()
          .single()
        if (!insertErr) setSettings(inserted)
        return inserted
      }
      throw error
    }
    setSettings(data)
    return data
  }, [user?.id])

  return { settings, loading, updateSettings }
}

export function useContacts() {
  const { user } = useAuth()
  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(() => {
    if (!user) {
      setContacts([])
      setLoading(false)
      return
    }
    supabase
      .from('contacts')
      .select('id, contact_user_id, display_name')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        setContacts(error ? [] : (data || []))
        setLoading(false)
      })
  }, [user?.id])

  useEffect(() => {
    setLoading(true)
    fetch()
  }, [fetch])

  const addContact = useCallback(async (contactUsername) => {
    if (!user) throw new Error('Not logged in')
    const clean = String(contactUsername || '').toLowerCase().replace(/^@/, '').trim()
    if (!clean) throw new Error('Enter a username')
    const { data: profile, error: profileErr } = await supabase
      .from('profiles')
      .select('id, username, full_name')
      .ilike('username', clean)
      .maybeSingle()
    if (profileErr || !profile) throw new Error('User not found')
    if (profile.id === user.id) throw new Error('You cannot add yourself as a contact')
    const { data, error } = await supabase
      .from('contacts')
      .insert({ user_id: user.id, contact_user_id: profile.id, display_name: profile.full_name || profile.username })
      .select()
      .single()
    if (error) {
      if (error.code === '23505') throw new Error('Already in your contacts')
      throw error
    }
    fetch()
    return data
  }, [user?.id, fetch])

  const removeContact = useCallback(async (contactId) => {
    if (!user) return
    await supabase.from('contacts').delete().eq('id', contactId).eq('user_id', user.id)
    fetch()
  }, [user?.id, fetch])

  return { contacts, loading, addContact, removeContact, refresh: fetch }
}

export function useInbox() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(() => {
    if (!user) {
      setItems([])
      setLoading(false)
      return
    }
    setLoading(true)
    supabase
      .from('inbox_items')
      .select(`
        id,
        ruom_id,
        read_at,
        created_at,
        sender_id,
        ruoms (id, slug, title, owner_id, user_logo_url, cover_gradient)
      `)
      .eq('recipient_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        setItems(error ? [] : (data || []))
        setLoading(false)
      })
  }, [user?.id])

  useEffect(() => {
    fetch()
  }, [fetch])

  useEffect(() => {
    if (!user?.id) return
    const channel = supabase
      .channel(`inbox_list:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inbox_items', filter: `recipient_id=eq.${user.id}` },
        () => fetch()
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [user?.id, fetch])

  const unreadCount = items.filter((i) => i.read_at == null).length
  const readCount = items.filter((i) => i.read_at != null).length

  const markRead = useCallback(async (id) => {
    if (!user) return
    const now = new Date().toISOString()
    const { error } = await supabase
      .from('inbox_items')
      .update({ read_at: now })
      .eq('id', id)
      .eq('recipient_id', user.id)
    if (!error) {
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, read_at: now } : i)))
    }
  }, [user?.id])

  const markUnread = useCallback(async (id) => {
    if (!user) return
    const { error } = await supabase
      .from('inbox_items')
      .update({ read_at: null })
      .eq('id', id)
      .eq('recipient_id', user.id)
    if (!error) {
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, read_at: null } : i)))
    }
  }, [user?.id])

  const markAllRead = useCallback(async () => {
    if (!user) return
    const now = new Date().toISOString()
    const { error } = await supabase
      .from('inbox_items')
      .update({ read_at: now })
      .eq('recipient_id', user.id)
      .is('read_at', null)
    if (!error) {
      setItems((prev) => prev.map((i) => (i.read_at ? i : { ...i, read_at: now })))
    }
  }, [user?.id])

  return {
    items,
    loading,
    unreadCount,
    readCount,
    markRead,
    markUnread,
    markAllRead,
    refresh: fetch,
  }
}

/** Lightweight hook for sidebar badge: true only when user has unread inbox items */
export function useHasUnreadInbox() {
  const { user } = useAuth()
  const [hasUnread, setHasUnread] = useState(false)

  const fetch = useCallback(() => {
    if (!user) {
      setHasUnread(false)
      return
    }
    supabase
      .from('inbox_items')
      .select('id')
      .eq('recipient_id', user.id)
      .is('read_at', null)
      .limit(1)
      .then(({ data }) => setHasUnread((data?.length ?? 0) > 0))
  }, [user?.id])

  useEffect(() => {
    fetch()
  }, [fetch])

  useEffect(() => {
    if (!user?.id) return
    const channel = supabase
      .channel(`inbox_items:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inbox_items', filter: `recipient_id=eq.${user.id}` },
        () => fetch()
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [user?.id, fetch])

  return hasUnread
}

export function useFavorites() {
  const { user } = useAuth()
  const [favorites, setFavorites] = useState([])
  const [favoriteIds, setFavoriteIds] = useState(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setFavorites([])
      setFavoriteIds(new Set())
      setLoading(false)
      return
    }
    supabase
      .from('favorites')
      .select(`
        id,
        ruom_id,
        ruoms (id, slug, title, owner_id, cover_gradient)
      `)
      .eq('user_id', user.id)
      .then(({ data, error }) => {
        const list = error ? [] : (data || [])
        setFavorites(list)
        setFavoriteIds(new Set(list.map((f) => f.ruom_id)))
        setLoading(false)
      })
  }, [user?.id])

  const toggleFavorite = useCallback(async (ruomId) => {
    if (!user) return
    const isFav = favoriteIds.has(ruomId)
    if (isFav) {
      await supabase.from('favorites').delete().eq('user_id', user.id).eq('ruom_id', ruomId)
      setFavoriteIds((prev) => {
        const next = new Set(prev)
        next.delete(ruomId)
        return next
      })
      setFavorites((prev) => prev.filter((f) => f.ruom_id !== ruomId))
    } else {
      const { data: ruom } = await supabase.from('ruoms').select('id, slug, title, owner_id, cover_gradient').eq('id', ruomId).single()
      const { data: favData } = await supabase.from('favorites').insert({ user_id: user.id, ruom_id: ruomId }).select().single()
      if (favData) {
        setFavoriteIds((prev) => new Set([...prev, ruomId]))
        setFavorites((prev) => [...prev, { ruom_id: ruomId, ruoms: ruom }])
      }
    }
    return !isFav
  }, [user?.id, favoriteIds])

  return { favorites, favoriteIds, loading, toggleFavorite }
}

export function useMyRuoms() {
  const { user } = useAuth()
  const [ruoms, setRuoms] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setRuoms([])
      setLoading(false)
      return
    }
    supabase
      .from('ruoms')
      .select('id, slug, title, created_at, cover_gradient')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        setRuoms(error ? [] : (data || []))
        setLoading(false)
      })
  }, [user?.id])

  const refresh = useCallback(() => {
    if (!user) return
    setLoading(true)
    supabase
      .from('ruoms')
      .select('id, slug, title, created_at, cover_gradient')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        setRuoms(error ? [] : (data || []))
        setLoading(false)
      })
  }, [user?.id])

  return { ruoms, loading, refresh }
}

/** Roles for multiple ruoms. Returns { [ruomId]: 'owner'|'admin'|'editor'|'viewer' }. canEdit = owner/admin/editor */
export function useRuomRoles(ruomIds) {
  const { user } = useAuth()
  const [roles, setRoles] = useState({})

  useEffect(() => {
    if (!user?.id || !ruomIds?.length) {
      setRoles({})
      return
    }
    const ids = [...new Set(ruomIds)].filter(Boolean)
    getRuomRoles(ids, user.id).then(setRoles)
  }, [user?.id, ruomIds?.length, ruomIds?.join(',')])

  const canEdit = useCallback((ruomId) => ['owner', 'admin', 'editor'].includes(roles[ruomId] || ''), [roles])
  return { roles, canEdit }
}

export function useNotifications() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(() => {
    if (!user) {
      setItems([])
      setLoading(false)
      return
    }
    supabase
      .from('notifications')
      .select(`
        id,
        type,
        ruom_id,
        comment_id,
        sender_id,
        payload,
        read_at,
        created_at,
        ruoms (slug, title, user_logo_url)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data, error }) => {
        setItems(error ? [] : (data || []))
        setLoading(false)
      })
  }, [user?.id])

  useEffect(() => {
    fetch()
  }, [fetch])

  useEffect(() => {
    if (!user?.id) return
    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        () => fetch()
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [user?.id, fetch])

  const markRead = useCallback(async (id) => {
    if (!user) return
    await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id).eq('user_id', user.id)
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, read_at: new Date().toISOString() } : i)))
  }, [user?.id])

  const markAllRead = useCallback(async () => {
    if (!user) return
    await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', user.id).is('read_at', null)
    fetch()
  }, [user?.id, fetch])

  return { items, loading, markRead, markAllRead, refresh: fetch }
}
