import { useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getMasteryNotificationTitle } from '../data/masteryOpen'

/** Listens for mastery completions and shows a toast when user completes a challenge. */
export default function MasteryNotificationListener() {
  const { user } = useAuth()
  const { showToast } = useToast()

  useEffect(() => {
    if (!user?.id) return

    const channel = supabase
      .channel(`mastery-notifications:${user.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'mastery_progress', filter: `user_id=eq.${user.id}` },
        (payload) => {
          const challengeId = payload.new?.challenge_id
          if (!challengeId) return
          showToast(getMasteryNotificationTitle(challengeId), 'success')
        }
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [user?.id, showToast])

  return null
}
