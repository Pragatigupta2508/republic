import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  HeartHandshake,
  Loader2,
  Play,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { LoadingState } from '../components/LoadingState'
import { useApp } from '../context/AppContext'
import {
  fetchComebackRecommendation,
  getApiError,
  toggleComebackSimulation,
} from '../services/api'

export function ComebackPage() {
  const navigate = useNavigate()
  const { user, setActiveWorkout, refreshAll, showToast } = useApp()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [simLoading, setSimLoading] = useState(false)
  const [error, setError] = useState('')

  const loadRecommendation = async (daysOverride) => {
    if (!user) return
    setLoading(true)
    setError('')
    try {
      const rec = await fetchComebackRecommendation({
        user_id: user.user_id,
        days_missed: daysOverride,
      })
      setData(rec)
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRecommendation(user?.comeback_mode_simulated ? 4 : undefined)
  }, [user?.user_id])

  const handleToggleSimulation = async () => {
    setSimLoading(true)
    try {
      const next = !user?.comeback_mode_simulated
      await toggleComebackSimulation(user.user_id, next)
      await refreshAll()
      await loadRecommendation(next ? 4 : undefined)
      showToast(
        next
          ? 'Simulated 4 missed days — Comeback Mode active!'
          : 'Simulation cleared — back to regular schedule.',
      )
    } catch (err) {
      showToast(getApiError(err), 'error')
    } finally {
      setSimLoading(false)
    }
  }

  const handleStartRestart = () => {
    if (data?.suggested_workout) {
      setActiveWorkout(data.suggested_workout)
      navigate(`/workout/${data.suggested_workout.workout_id}`)
    }
  }

  if (loading) return <LoadingState label="Preparing your guilt-free restart plan..." />

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/home')}
          className="w-9 h-9 rounded-xl border border-white/10 bg-white/[0.04] flex items-center justify-center text-[#F4F7F2]"
          aria-label="Back home"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <span className="rep-chip-lime">
          <HeartHandshake className="w-3.5 h-3.5" />
          Comeback Mode
        </span>
        <div className="w-9" />
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-400/30 text-[12px] text-red-200">
          {error}
        </div>
      )}

      {data && (
        <>
          {/* Empathy Hero */}
          <section className="rep-card-glow p-5 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#B7FF00]/15 border border-[#B7FF00]/30 flex items-center justify-center">
              <HeartHandshake className="w-6 h-6 text-[#B7FF00]" />
            </div>
            <h1 className="text-[24px] leading-[1.15] font-extrabold tracking-tight text-[#F4F7F2]">
              {data.headline}
            </h1>
            <p className="text-[14px] text-[#A4AEA5] leading-relaxed">{data.message}</p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-xl bg-black/25 border border-white/[0.07] p-3">
                <p className="text-[11px] font-semibold text-[#A4AEA5]">Time away</p>
                <p className="text-[20px] font-extrabold text-[#F4F7F2] tabular-nums mt-0.5">
                  {data.days_since_last_workout}d
                </p>
              </div>
              <div className="rounded-xl bg-black/25 border border-white/[0.07] p-3">
                <p className="text-[11px] font-semibold text-[#A4AEA5]">Restart length</p>
                <p className="text-[20px] font-extrabold text-[#B7FF00] tabular-nums mt-0.5">
                  {data.restart_workout_duration} min
                </p>
              </div>
            </div>
          </section>

          {/* Reassurance Points */}
          <section className="rep-card p-4 space-y-2.5">
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#A4AEA5]">
              Progress is still yours
            </h2>
            {data.encouragement_points.map((pt, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-[13px] text-[#F4F7F2]">
                <CheckCircle2 className="w-4 h-4 text-[#B7FF00] shrink-0 mt-0.5" />
                <span>{pt}</span>
              </div>
            ))}
          </section>

          {/* Schedule Adjustment */}
          <section className="rep-card p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0">
              <CalendarClock className="w-4 h-4 text-[#B7FF00]" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-[#F4F7F2]">Adjusted schedule</p>
              <p className="text-[12px] text-[#A4AEA5] mt-1 leading-relaxed">
                {data.suggested_schedule_adjustment}
              </p>
            </div>
          </section>

          {/* Restart Workout Preview */}
          <section className="rep-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="rep-chip">
                <Sparkles className="w-3 h-3 text-[#B7FF00]" />
                {data.generation_source?.startsWith('llm_') ? data.generated_by : 'Rule-Based Restart'}
              </span>
              <span className="text-[12px] font-bold text-[#B7FF00]">Gentle</span>
            </div>
            <div>
              <h3 className="text-[17px] font-extrabold text-[#F4F7F2]">
                {data.suggested_workout?.workout_title}
              </h3>
              <p className="text-[12px] text-[#A4AEA5] mt-0.5">
                {data.suggested_workout?.exercises?.length || 4} low-pressure moves with extra rest.
              </p>
            </div>
            <button type="button" onClick={handleStartRestart} className="rep-btn-primary">
              <Play className="w-4 h-4 fill-current" />
              Start Easy Restart ({data.restart_workout_duration} min)
            </button>
          </section>

          {/* Reviewer Demo Simulator */}
          <section className="rep-card p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-[#F4F7F2]">Demo Inactivity Toggle</p>
              <p className="text-[11px] text-[#A4AEA5] mt-0.5">
                {user?.comeback_mode_simulated
                  ? 'Simulating 4 missed days on Home dashboard.'
                  : 'Test how Home adapts when a user misses 4 days.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleSimulation}
              disabled={simLoading}
              className="rep-pill shrink-0"
            >
              {simLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3 h-3" />
              )}
              {user?.comeback_mode_simulated ? 'Clear' : 'Simulate'}
            </button>
          </section>
        </>
      )}
    </div>
  )
}
