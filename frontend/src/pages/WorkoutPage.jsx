import React, { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Loader2,
  Pause,
  Play,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Timer,
} from 'lucide-react'
import { LoadingState } from '../components/LoadingState'
import { ModalPortal } from '../components/ModalPortal'
import { useApp } from '../context/AppContext'
import {
  adaptAIWorkout,
  completeWorkoutApi,
  fetchWorkout,
  generateAIWorkout,
  getApiError,
} from '../services/api'
import { formatEquipment } from '../utils/formatters'

function formatClock(sec) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function WorkoutPage() {
  const { workoutId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user, activeWorkout, setActiveWorkout, setLastCompletion, refreshAll, showToast } = useApp()

  const [workout, setWorkout] = useState(
    activeWorkout && activeWorkout.workout_id === workoutId ? activeWorkout : null,
  )
  const [loading, setLoading] = useState(!workout)
  const [error, setError] = useState('')
  const [completedIds, setCompletedIds] = useState([])
  const [started, setStarted] = useState(false)
  const [paused, setPaused] = useState(false)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [showWarmup, setShowWarmup] = useState(false)
  const [showCooldown, setShowCooldown] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [showFinishModal, setShowFinishModal] = useState(false)
  const [feedback, setFeedback] = useState('just_right')

  // Adapt modal state
  const [showAdapt, setShowAdapt] = useState(searchParams.get('adapt') === '1')
  const [adapting, setAdapting] = useState(false)
  const [adaptForm, setAdaptForm] = useState({
    new_duration: user?.available_time || 20,
    new_equipment: user?.equipment || 'none',
    energy_level: 'normal',
    reason: '',
  })

  useEffect(() => {
    let active = true
    async function load() {
      if (!user) return
      if (workoutId === 'new') {
        try {
          setLoading(true)
          const plan = await generateAIWorkout({
            user_id: user.user_id,
            available_time: user.available_time,
            equipment: user.equipment,
          })
          if (!active) return
          setWorkout(plan)
          setActiveWorkout(plan)
          setCompletedIds([])
          navigate(`/workout/${plan.workout_id}`, { replace: true })
        } catch (err) {
          if (active) setError(getApiError(err))
        } finally {
          if (active) setLoading(false)
        }
        return
      }
      if (workout && workout.workout_id === workoutId) {
        setLoading(false)
        return
      }
      try {
        setLoading(true)
        const doc = await fetchWorkout(workoutId)
        if (!active) return
        setWorkout(doc)
        setCompletedIds((doc.exercises || []).filter((e) => e.completed).map((e) => e.exercise_id))
      } catch (err) {
        if (active) setError(getApiError(err))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [workoutId, user])

  useEffect(() => {
    if (!started || paused) return
    const timer = window.setInterval(() => setElapsedSec((s) => s + 1), 1000)
    return () => window.clearInterval(timer)
  }, [started, paused])

  const toggleExercise = (id) => {
    if (!started) setStarted(true)
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const handleAdaptSubmit = async (e) => {
    e.preventDefault()
    setAdapting(true)
    try {
      const plan = await adaptAIWorkout({
        user_id: user.user_id,
        workout_id: workout?.workout_id,
        new_duration: Number(adaptForm.new_duration),
        new_equipment: adaptForm.new_equipment,
        energy_level: adaptForm.energy_level,
        reason: adaptForm.reason || 'Adjusted from workout screen',
      })
      setWorkout(plan)
      setActiveWorkout(plan)
      setCompletedIds([])
      setElapsedSec(0)
      setStarted(false)
      setPaused(false)
      setShowAdapt(false)
      showToast('Plan adapted to fit your day!')
      navigate(`/workout/${plan.workout_id}`, { replace: true })
    } catch (err) {
      showToast(getApiError(err), 'error')
    } finally {
      setAdapting(false)
    }
  }

  const handleFinishConfirm = async () => {
    if (!workout) return
    setFinishing(true)
    try {
      const actualMins = Math.max(1, Math.round(elapsedSec / 60) || workout.duration)
      const idsToSave = completedIds.length > 0 ? completedIds : workout.exercises.map((e) => e.exercise_id)
      const result = await completeWorkoutApi(workout.workout_id, {
        actual_duration: actualMins >= 5 ? actualMins : workout.duration,
        completed_exercise_ids: idsToSave,
        feedback,
        contribute_to_squad: true,
      })
      setLastCompletion(result)
      await refreshAll()
      navigate('/workout-complete')
    } catch (err) {
      showToast(getApiError(err), 'error')
    } finally {
      setFinishing(false)
    }
  }

  if (loading) return <LoadingState label="Personalizing today's session..." />

  if (error || !workout) {
    return (
      <div className="space-y-4 pt-6 animate-fade-up">
        <button onClick={() => navigate('/home')} className="rep-chip hover:text-[#F4F7F2]">
          <ArrowLeft className="w-3.5 h-3.5" /> Back home
        </button>
        <div className="rep-card p-6 text-center space-y-3">
          <p className="text-[15px] font-bold text-[#F4F7F2]">Could not load workout</p>
          <p className="text-[13px] text-[#A4AEA5]">{error || 'Workout not found.'}</p>
          <button onClick={() => navigate('/home')} className="rep-btn-primary">
            Return to Dashboard
          </button>
        </div>
      </div>
    )
  }

  const totalEx = workout.exercises.length
  const doneCount = completedIds.length
  const completionPct = totalEx ? Math.round((doneCount / totalEx) * 100) : 0
  const isLLM = workout.generation_source?.startsWith('llm_')

  return (
    <div className="space-y-4 pb-6 animate-fade-up">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate('/home')}
          className="w-9 h-9 rounded-xl border border-white/10 bg-white/[0.04] flex items-center justify-center text-[#F4F7F2] hover:bg-white/[0.08]"
          aria-label="Back to home"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#F4F7F2] tabular-nums bg-white/[0.05] px-3 py-1.5 rounded-full border border-white/[0.09]">
          <Timer className="w-3.5 h-3.5 text-[#B7FF00]" />
          {formatClock(elapsedSec)}
        </div>
        <button
          type="button"
          onClick={() => setShowAdapt(true)}
          className="rep-pill"
        >
          <SlidersHorizontal className="w-3 h-3" />
          Adapt
        </button>
      </div>

      {/* Header Card */}
      <section className="rep-card-glow p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="rep-chip-lime">
            <Sparkles className="w-3 h-3" />
            {isLLM ? workout.generated_by : 'Adaptive Plan (Rule-Based)'}
          </span>
          {workout.is_comeback && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-[#F4F7F2]">
              Comeback Session
            </span>
          )}
        </div>

        <div>
          <h1 className="text-[22px] font-extrabold tracking-tight text-[#F4F7F2] leading-tight">
            {workout.workout_title}
          </h1>
          <div className="flex items-center gap-3 text-[12px] text-[#A4AEA5] mt-1.5 font-medium">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#B7FF00]" /> {workout.duration} min
            </span>
            <span>·</span>
            <span>{workout.difficulty}</span>
            <span>·</span>
            <span>{formatEquipment(workout.equipment)}</span>
          </div>
        </div>

        {workout.ai_note && (
          <div className="p-3 rounded-xl bg-black/25 border border-white/[0.07] text-[12px] text-[#A4AEA5] leading-relaxed flex gap-2">
            <Info className="w-4 h-4 text-[#B7FF00] shrink-0 mt-0.5" />
            <span>{workout.ai_note}</span>
          </div>
        )}

        {/* Session controls */}
        <div className="flex items-center gap-2 pt-1">
          {!started ? (
            <button
              type="button"
              onClick={() => {
                setStarted(true)
                setPaused(false)
              }}
              className="rep-btn-primary py-3"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Session Timer
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="rep-btn-secondary py-3 flex-1"
            >
              {paused ? (
                <>
                  <Play className="w-4 h-4 text-[#B7FF00]" /> Resume
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 text-[#B7FF00]" /> Pause
                </>
              )}
            </button>
          )}
        </div>

        {/* Exercise completion bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-[#A4AEA5]">Exercises completed</span>
            <span className="text-[#B7FF00] tabular-nums">
              {doneCount}/{totalEx} ({completionPct}%)
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-white/[0.08] overflow-hidden">
            <div
              className="h-full bg-[#B7FF00] rounded-full transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Warm-up Accordion */}
      {workout.warmup?.length > 0 && (
        <div className="rep-card overflow-hidden">
          <button
            type="button"
            onClick={() => setShowWarmup((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between text-left"
          >
            <div>
              <p className="text-[13px] font-bold text-[#F4F7F2]">Warm-up</p>
              <p className="text-[11px] text-[#A4AEA5]">{workout.warmup.length} gentle prep steps (~3 min)</p>
            </div>
            {showWarmup ? <ChevronUp className="w-4 h-4 text-[#A4AEA5]" /> : <ChevronDown className="w-4 h-4 text-[#A4AEA5]" />}
          </button>
          {showWarmup && (
            <div className="px-4 pb-3 space-y-2 border-t border-white/[0.06] pt-3">
              {workout.warmup.map((w, idx) => (
                <div key={idx} className="flex items-start justify-between gap-2 text-[12px]">
                  <div>
                    <p className="font-semibold text-[#F4F7F2]">{w.name}</p>
                    <p className="text-[#A4AEA5] text-[11px]">{w.tip}</p>
                  </div>
                  <span className="text-[#B7FF00] font-bold shrink-0">{w.duration}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Exercise Checklist */}
      <section className="space-y-2.5">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#A4AEA5] px-1">
          Main Exercises — Tap to complete
        </h2>
        {workout.exercises.map((ex, idx) => {
          const isDone = completedIds.includes(ex.exercise_id)
          return (
            <button
              key={ex.exercise_id}
              type="button"
              onClick={() => toggleExercise(ex.exercise_id)}
              className={`w-full text-left p-4 rounded-[18px] border transition-all duration-150 flex items-start gap-3 ${
                isDone
                  ? 'bg-[#B7FF00]/[0.09] border-[#B7FF00]/45'
                  : 'rep-card hover:border-white/20'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-[12px] font-extrabold transition-all ${
                  isDone
                    ? 'bg-[#B7FF00] text-[#101800]'
                    : 'bg-white/[0.07] text-[#A4AEA5] border border-white/10'
                }`}
              >
                {isDone ? <Check className="w-4 h-4" strokeWidth={3} /> : idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`text-[15px] font-bold ${
                      isDone ? 'text-[#B7FF00] line-through decoration-[#B7FF00]/50' : 'text-[#F4F7F2]'
                    }`}
                  >
                    {ex.name}
                  </p>
                  <span className="text-[11px] font-semibold text-[#A4AEA5] shrink-0">
                    {ex.sets} × {ex.reps}
                  </span>
                </div>
                <p className="text-[12px] text-[#A4AEA5] mt-1 leading-snug">{ex.explanation}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="rep-chip py-0.5 px-2 text-[10px]">{ex.muscle_group}</span>
                  <span className="text-[10px] font-semibold text-[#A4AEA5]">Rest {ex.rest_seconds}s</span>
                </div>
              </div>
            </button>
          )
        })}
      </section>

      {/* Cooldown Accordion */}
      {workout.cooldown?.length > 0 && (
        <div className="rep-card overflow-hidden">
          <button
            type="button"
            onClick={() => setShowCooldown((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between text-left"
          >
            <div>
              <p className="text-[13px] font-bold text-[#F4F7F2]">Cooldown</p>
              <p className="text-[11px] text-[#A4AEA5]">{workout.cooldown.length} calming stretches (~2 min)</p>
            </div>
            {showCooldown ? <ChevronUp className="w-4 h-4 text-[#A4AEA5]" /> : <ChevronDown className="w-4 h-4 text-[#A4AEA5]" />}
          </button>
          {showCooldown && (
            <div className="px-4 pb-3 space-y-2 border-t border-white/[0.06] pt-3">
              {workout.cooldown.map((c, idx) => (
                <div key={idx} className="flex items-start justify-between gap-2 text-[12px]">
                  <div>
                    <p className="font-semibold text-[#F4F7F2]">{c.name}</p>
                    <p className="text-[#A4AEA5] text-[11px]">{c.tip}</p>
                  </div>
                  <span className="text-[#B7FF00] font-bold shrink-0">{c.duration}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Safety reminder */}
      <div className="px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-start gap-2 text-[11px] text-[#A4AEA5] leading-relaxed">
        <ShieldAlert className="w-4 h-4 text-[#A4AEA5] shrink-0 mt-0.5" />
        <span>
          {workout.safety_reminder ||
            'General fitness guidance only. Stop immediately if you feel pain or dizziness.'}
        </span>
      </div>

      {/* Finish CTA */}
      <button
        type="button"
        onClick={() => setShowFinishModal(true)}
        className="rep-btn-primary"
      >
        <Check className="w-4 h-4" strokeWidth={3} />
        Finish Workout
      </button>

      {/* Adapt Workout Modal */}
      {showAdapt && (
        <ModalPortal onClose={() => setShowAdapt(false)}>
          <form
            onSubmit={handleAdaptSubmit}
            className="w-full max-w-[400px] rep-card-glow p-5 space-y-4 animate-pop-in"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[18px] font-extrabold text-[#F4F7F2]">Adjust My Plan</h3>
                <p className="text-[12px] text-[#A4AEA5]">Re-generate based on today&apos;s reality.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdapt(false)}
                className="text-[12px] font-bold text-[#A4AEA5] hover:text-[#F4F7F2]"
              >
                Close
              </button>
            </div>

            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5] block mb-1.5">
                Time available
              </span>
              <div className="grid grid-cols-4 gap-2">
                {[10, 20, 30, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setAdaptForm({ ...adaptForm, new_duration: m })}
                    className={`py-2.5 rounded-xl text-[13px] font-extrabold border ${
                      adaptForm.new_duration === m
                        ? 'bg-[#B7FF00] text-[#101800] border-[#B7FF00]'
                        : 'bg-white/[0.04] border-white/10 text-[#F4F7F2]'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5] block mb-1.5">
                Equipment
              </span>
              <div className="grid grid-cols-3 gap-2">
                {['none', 'dumbbells', 'full_gym'].map((eq) => (
                  <button
                    key={eq}
                    type="button"
                    onClick={() => setAdaptForm({ ...adaptForm, new_equipment: eq })}
                    className={`py-2.5 px-2 rounded-xl text-[12px] font-bold border ${
                      adaptForm.new_equipment === eq
                        ? 'bg-[#B7FF00]/15 border-[#B7FF00] text-[#B7FF00]'
                        : 'bg-white/[0.04] border-white/10 text-[#A4AEA5]'
                    }`}
                  >
                    {formatEquipment(eq).replace('No equipment', 'None')}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5] block mb-1.5">
                Energy level
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'low', label: 'Low / Easy' },
                  { id: 'normal', label: 'Steady' },
                  { id: 'high', label: 'Energized' },
                ].map((en) => (
                  <button
                    key={en.id}
                    type="button"
                    onClick={() => setAdaptForm({ ...adaptForm, energy_level: en.id })}
                    className={`py-2.5 px-2 rounded-xl text-[12px] font-bold border ${
                      adaptForm.energy_level === en.id
                        ? 'bg-[#B7FF00]/15 border-[#B7FF00] text-[#B7FF00]'
                        : 'bg-white/[0.04] border-white/10 text-[#A4AEA5]'
                    }`}
                  >
                    {en.label}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" disabled={adapting} className="rep-btn-primary">
              {adapting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Adapting plan...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Update Workout
                </>
              )}
            </button>
          </form>
        </ModalPortal>
      )}

      {/* Finish Confirmation + Feedback Modal */}
      {showFinishModal && (
        <ModalPortal onClose={() => setShowFinishModal(false)}>
          <div className="w-full max-w-[400px] rep-card-glow p-5 space-y-4 animate-pop-in">
            <div>
              <h3 className="text-[19px] font-extrabold text-[#F4F7F2]">How did that feel?</h3>
              <p className="text-[12px] text-[#A4AEA5] mt-0.5">
                Your feedback tunes tomorrow&apos;s recommendation automatically.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'too_easy', label: 'Too easy' },
                { id: 'just_right', label: 'Just right' },
                { id: 'challenging', label: 'Tough' },
              ].map((fb) => (
                <button
                  key={fb.id}
                  type="button"
                  onClick={() => setFeedback(fb.id)}
                  className={`py-3 rounded-xl text-[13px] font-bold border ${
                    feedback === fb.id
                      ? 'bg-[#B7FF00] text-[#101800] border-[#B7FF00]'
                      : 'bg-white/[0.04] border-white/10 text-[#F4F7F2]'
                  }`}
                >
                  {fb.label}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleFinishConfirm}
                disabled={finishing}
                className="rep-btn-primary"
              >
                {finishing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving your win...
                  </>
                ) : (
                  'Complete & Log Win'
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowFinishModal(false)}
                className="rep-btn-secondary"
              >
                Keep going
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  )
}
