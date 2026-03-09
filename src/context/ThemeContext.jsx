import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const STORAGE_KEY = 'ruom-theme'
export const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || 'dark'
    } catch {
      return 'dark'
    }
  })
  const [userId, setUserId] = useState(null)

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUserId(session?.user?.id ?? null)
    })
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id ?? null)
    })
    return () => subscription?.unsubscribe()
  }, [])

  useEffect(() => {
    if (!userId) return
    supabase
      .from('user_settings')
      .select('theme')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.theme && data.theme !== theme) {
          setThemeState(data.theme)
          try {
            localStorage.setItem(STORAGE_KEY, data.theme)
          } catch {}
        }
      })
  }, [userId])

  const setTheme = useCallback((value) => {
    const next = value === 'light' ? 'light' : 'dark'
    setThemeState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {}
    if (userId) {
      supabase
        .from('user_settings')
        .upsert(
          { user_id: userId, theme: next, updated_at: new Date().toISOString() },
          { onConflict: 'user_id' }
        )
        .then(() => {})
    }
  }, [userId])

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) return { theme: 'dark', setTheme: () => {} }
  return ctx
}
