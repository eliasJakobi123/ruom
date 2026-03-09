import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const applySession = async (session) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        await fetchProfile(session.user.id)
      } else {
        setProfile(null)
      }
      setLoading(false)
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session)
    })

    supabase.auth.getSession().then(({ data: { session } }) => applySession(session)).catch(() => applySession(null))

    return () => subscription.unsubscribe()
  }, [])

  async function fetchProfile(userId) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    if (!error) setProfile(data)
    else setProfile(null)
  }

  async function signUp({ email, password, fullName, username }) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          username: username?.toLowerCase().replace(/^@/, '').replace(/\s/g, '_') || undefined,
        },
      },
    })
    if (error) throw error
    return data
  }

  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  }

  async function signOut() {
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
  }

  async function checkUsernameAvailability(username) {
    const clean = String(username || '').toLowerCase().replace(/^@/, '').replace(/\s/g, '_').slice(0, 30)
    if (clean.length < 3) return { available: false, error: 'Username must be at least 3 characters' }
    if (!/^[a-z0-9_]+$/.test(clean)) return { available: false, error: 'Only lowercase letters, numbers and underscores allowed' }
    const { data, error } = await supabase.rpc('is_username_available', { check_username: clean })
    if (error) return { available: false, error: error.message }
    return { available: !!data, clean }
  }

  async function updateProfile(updates) {
    if (!user) throw new Error('Not logged in')
    const { data, error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', user.id)
      .select()
      .single()
    if (error) throw error
    setProfile(data)
    return data
  }

  const value = {
    user,
    profile,
    loading,
    signUp,
    signIn,
    signOut,
    checkUsernameAvailability,
    updateProfile,
    refreshProfile: () => user && fetchProfile(user.id),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
