import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  bootstrapDemo,
  fetchAchievements,
  fetchHealth,
  fetchProgress,
  fetchSquad,
  fetchUser,
  fetchUserWorkouts,
  getApiError,
  resetDemoData,
} from '../services/api'

const AppContext = createContext(null)
const STORAGE_KEY = 'republic_active_user_id'

export function AppProvider({ children }) {
  const [user, setUser] = useState(null)
  const [progress, setProgress] = useState(null)
  const [squad, setSquad] = useState(null)
  const [workouts, setWorkouts] = useState([])
  const [activeWorkout, setActiveWorkout] = useState(null)
  const [lastCompletion, setLastCompletion] = useState(null)
  const [achievements, setAchievements] = useState([])
  const [health, setHealth] = useState(null)
  const [bootLoading, setBootLoading] = useState(true)
  const [bootError, setBootError] = useState(null)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, tone = 'lime') => {
    setToast({ id: Date.now(), message, tone })
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.message === message ? null : prev))
    }, 3400)
  }, [])

  const loadUserBundle = useCallback(async (userId) => {
    const [u, prog, wks, achData] = await Promise.all([
      fetchUser(userId),
      fetchProgress(userId),
      fetchUserWorkouts(userId, 12),
      fetchAchievements(userId),
    ])
    setUser(u)
    setProgress(prog)
    setWorkouts(wks)
    setAchievements(achData.achievements || [])
    const pending = wks.find((w) => !w.completed)
    setActiveWorkout(pending || wks[0] || null)

    if (u.squad_id) {
      try {
        const sq = await fetchSquad(u.squad_id, userId)
        setSquad(sq)
      } catch {
        setSquad(null)
      }
    } else {
      setSquad(null)
    }
    return { user: u, progress: prog }
  }, [])

  const enterDemoMode = useCallback(async () => {
    setBootError(null)
    const data = await bootstrapDemo()
    const demoId = data.user.user_id
    localStorage.setItem(STORAGE_KEY, demoId)
    await loadUserBundle(demoId)
    showToast('Welcome to the REPUBLIC demo!')
    return data.user
  }, [loadUserBundle, showToast])

  const refreshAll = useCallback(
    async (overrideUserId) => {
      const uid = overrideUserId || user?.user_id || localStorage.getItem(STORAGE_KEY)
      if (!uid) return
      await loadUserBundle(uid)
    },
    [user?.user_id, loadUserBundle],
  )

  const handleResetDemo = useCallback(async () => {
    const data = await resetDemoData()
    const demoId = data.user.user_id
    localStorage.setItem(STORAGE_KEY, demoId)
    setLastCompletion(null)
    await loadUserBundle(demoId)
    showToast('Demo data reset to fresh state.')
  }, [loadUserBundle, showToast])

  const signOutToWelcome = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setUser(null)
    setProgress(null)
    setSquad(null)
    setWorkouts([])
    setActiveWorkout(null)
    setAchievements([])
    setLastCompletion(null)
  }, [])

  useEffect(() => {
    let mounted = true
    async function init() {
      try {
        const h = await fetchHealth().catch(() => null)
        if (mounted && h) setHealth(h)
        const storedId = localStorage.getItem(STORAGE_KEY)
        if (storedId) {
          try {
            await loadUserBundle(storedId)
          } catch {
            localStorage.removeItem(STORAGE_KEY)
          }
        }
      } catch (err) {
        if (mounted) setBootError(getApiError(err))
      } finally {
        if (mounted) setBootLoading(false)
      }
    }
    init()
    return () => {
      mounted = false
    }
  }, [loadUserBundle])

  const value = {
    user,
    setUser,
    progress,
    setProgress,
    squad,
    setSquad,
    workouts,
    setWorkouts,
    activeWorkout,
    setActiveWorkout,
    lastCompletion,
    setLastCompletion,
    achievements,
    setAchievements,
    health,
    bootLoading,
    bootError,
    toast,
    showToast,
    enterDemoMode,
    loadUserBundle,
    refreshAll,
    handleResetDemo,
    signOutToWelcome,
    persistUserId: (id) => localStorage.setItem(STORAGE_KEY, id),
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
