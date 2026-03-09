import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabase'
import { useAuth } from '../context/AuthContext'
import { MASTERY_CHALLENGES } from '../data/masteryOpen'

export function useMastery() {
  const { user } = useAuth()
  const [completed, setCompleted] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchCompleted = useCallback(() => {
    if (!user) {
      setCompleted([])
      setLoading(false)
      return
    }
    setLoading(true)
    Promise.resolve()
      .then(() => supabase.rpc('check_mastery_challenges', { p_user_id: user.id }))
      .catch(() => {})
      .then(() =>
        supabase
          .from('mastery_progress')
          .select('challenge_id, completed_at')
          .eq('user_id', user.id)
      )
      .then(({ data, error }) => {
        setCompleted(error ? [] : (data || []).map((c) => c.challenge_id))
        setLoading(false)
      })
      .catch(() => {
        setCompleted([])
        setLoading(false)
      })
  }, [user?.id])

  useEffect(() => {
    fetchCompleted()
  }, [fetchCompleted])

  useEffect(() => {
    if (!user?.id) return
    const channel = supabase
      .channel(`mastery:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mastery_progress', filter: `user_id=eq.${user.id}` },
        () => fetchCompleted()
      )
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [user?.id, fetchCompleted])

  const openChallenges = MASTERY_CHALLENGES.filter((o) => !completed.includes(o.id))
  const completedChallenges = MASTERY_CHALLENGES.filter((o) => completed.includes(o.id))
  const totalCount = MASTERY_CHALLENGES.length
  const completedCount = completedChallenges.length
  const progress = totalCount > 0 ? completedCount / totalCount : 0
  const totalRewardBytes = MASTERY_CHALLENGES.reduce((s, c) => s + (c.rewardBytes || 0), 0)
  const earnedBytes = completedChallenges.reduce((s, c) => s + (c.rewardBytes || 0), 0)

  return {
    completed,
    completedChallenges,
    openChallenges,
    completedCount,
    totalCount,
    progress,
    loading,
    earnedBytes,
    totalRewardBytes,
    refresh: fetchCompleted,
  }
}
