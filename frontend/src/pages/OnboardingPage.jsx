import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Dumbbell,
  Flame,
  HeartPulse,
  Loader2,
  Sparkles,
  Users,
} from 'lucide-react'
import { BrandMark } from '../components/BrandMark'
import { useApp } from '../context/AppContext'
import { createUser, generateAIWorkout, getApiError } from '../services/api'
import { DAYS_OF_WEEK } from '../utils/formatters'

const GOALS = [
  { id: 'general_fitness', label: 'General fitness', desc: 'Feel energized & consistent' },
  { id: 'strength', label: 'Strength', desc: 'Build everyday power' },
  { id: 'flexibility', label: 'Flexibility', desc: 'Move easier, less stiffness' },
  { id: 'weight_management', label: 'Weight management', desc: 'Active, sustainable habits' },
]

const TIMES = [10, 20, 30, 45]

const EQUIPMENT = [
  { id: 'none', label: 'No equipment', desc: 'Bodyweight, dorm-friendly' },
  { id: 'dumbbells', label: 'Dumbbells', desc: 'Basic free weights' },
  { id: 'full_gym', label: 'Full gym', desc: 'Machines, cables & weights' },
]

const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Mostly seated', desc: 'Desk or lectures most days' },
  { id: 'lightly_active', label: 'Lightly active', desc: 'Casual walks 1–3x / week' },
  { id: 'moderately_active', label: 'Moderately active', desc: 'Already moving regularly' },
]

export function OnboardingPage() {
  const navigate = useNavigate()
  const { enterDemoMode, loadUserBundle, persistUserId, showToast } = useApp()

  const [step, setStep] = useState(0) // 0 = welcome, 1..3 = setup steps
  const [submitting, setSubmitting] = useState(false)
  const [demoLoading, setDemoLoading] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    name: '',
    age: 21,
    fitness_level: 'beginner',
    goals: ['general_fitness'],
    available_time: 20,
    equipment: 'none',
    preferred_days: ['Mon', 'Wed', 'Fri', 'Sat'],
    activity_level: 'lightly_active',
  })

  const toggleGoal = (id) => {
    setForm((prev) => {
      const exists = prev.goals.includes(id)
      if (exists && prev.goals.length === 1) return prev
      return {
        ...prev,
        goals: exists ? prev.goals.filter((g) => g !== id) : [...prev.goals.slice(-1), id],
      }
    })
  }

  const toggleDay = (day) => {
    setForm((prev) => {
      const exists = prev.preferred_days.includes(day)
      if (exists && prev.preferred_days.length === 1) return prev
      return {
        ...prev,
        preferred_days: exists
          ? prev.preferred_days.filter((d) => d !== day)
          : [...prev.preferred_days, day],
      }
    })
  }

  const handleExploreDemo = async () => {
    setDemoLoading(true)
    setError('')
    try {
      await enterDemoMode()
      navigate('/home')
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setDemoLoading(false)
    }
  }

  const handleCompleteOnboarding = async () => {
    setSubmitting(true)
    setError('')
    try {
      const created = await createUser({
        ...form,
        name: form.name.trim() || 'Mover',
        age: Number(form.age) || 21,
        is_demo: false,
      })
      persistUserId(created.user_id)
      await generateAIWorkout({
        user_id: created.user_id,
        available_time: form.available_time,
        equipment: form.equipment,
      })
      await loadUserBundle(created.user_id)
      showToast(`Welcome, ${created.name}! Your first plan is ready.`)
      navigate('/home')
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (step === 0) {
    return (
      <div className="flex flex-col min-h-[calc(100vh-52px)] sm:min-h-[756px] justify-between animate-fade-up">
        <div className="pt-2 flex items-center justify-between">
          <BrandMark size="md" />
          <span className="rep-chip-lime">
            <Sparkles className="w-3 h-3" />
            Beta
          </span>
        </div>

        <div className="my-8 space-y-6">
          <div className="space-y-3">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#B7FF00]">
              Every rep moves you forward.
            </p>
            <h1 className="text-[36px] leading-[1.08] font-extrabold tracking-[-0.03em] text-[#F4F7F2]">
              Fitness built for real life, not guilt.
            </h1>
            <p className="text-[15px] leading-relaxed text-[#A4AEA5]">
              Personalized beginner-friendly workouts paired with small-group squad missions that make showing up feel lighter.
            </p>
          </div>

          {/* Value pills */}
          <div className="grid grid-cols-1 gap-3">
            <div className="rep-card p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#B7FF00]/12 border border-[#B7FF00]/25 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#B7FF00]" />
              </div>
              <div>
                <p className="text-[14px] font-bold text-[#F4F7F2]">AI-Adaptive Workouts</p>
                <p className="text-[12px] text-[#A4AEA5]">Fits your time, energy, and equipment each day.</p>
              </div>
            </div>
            <div className="rep-card p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#B7FF00]/12 border border-[#B7FF00]/25 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5 text-[#B7FF00]" />
              </div>
              <div>
                <p className="text-[14px] font-bold text-[#F4F7F2]">Collaborative Squad Missions</p>
                <p className="text-[12px] text-[#A4AEA5]">Hit shared weekly goals together — zero ego.</p>
              </div>
            </div>
            <div className="rep-card p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#B7FF00]/12 border border-[#B7FF00]/25 flex items-center justify-center shrink-0">
                <HeartPulse className="w-5 h-5 text-[#B7FF00]" />
              </div>
              <div>
                <p className="text-[14px] font-bold text-[#F4F7F2]">Forgiving Comeback Mode</p>
                <p className="text-[12px] text-[#A4AEA5]">Missed a few days? Restart gently, progress intact.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3 pb-2">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-400/30 text-[12px] text-red-200">
              {error}
            </div>
          )}
          <button
            type="button"
            onClick={() => setStep(1)}
            className="rep-btn-primary"
          >
            Start your journey
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleExploreDemo}
            disabled={demoLoading}
            className="rep-btn-secondary"
          >
            {demoLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#B7FF00]" />
                Loading demo experience...
              </>
            ) : (
              <>
                <Flame className="w-4 h-4 text-[#B7FF00]" />
                Explore Demo (Instant Access)
              </>
            )}
          </button>
          <p className="text-center text-[11px] text-[#A4AEA5]/80">
            No account needed to explore. General fitness guidance only.
          </p>
        </div>
      </div>
    )
  }

  const progressPct = (step / 3) * 100

  return (
    <div className="flex flex-col min-h-[calc(100vh-52px)] sm:min-h-[756px] justify-between animate-fade-up">
      <div>
        {/* Top bar */}
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="w-9 h-9 rounded-xl border border-white/10 bg-white/[0.04] flex items-center justify-center text-[#F4F7F2] hover:bg-white/[0.08]"
            aria-label="Go back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-[12px] font-bold text-[#A4AEA5] tabular-nums">
            Step {step} of 3
          </span>
          <button
            type="button"
            onClick={handleExploreDemo}
            className="text-[12px] font-bold text-[#B7FF00] hover:underline"
          >
            Demo
          </button>
        </div>

        {/* Progress track */}
        <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden mb-7">
          <div
            className="h-full bg-[#B7FF00] rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-[26px] font-extrabold tracking-tight text-[#F4F7F2]">
                Let&apos;s make this yours
              </h2>
              <p className="text-[14px] text-[#A4AEA5] mt-1">
                Just the basics so workouts feel approachable from day one.
              </p>
            </div>

            <div className="space-y-3">
              <label className="block">
                <span className="text-[12px] font-bold text-[#A4AEA5] uppercase tracking-wider mb-1.5 block">
                  Name or nickname
                </span>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Alex, Sam, Maya"
                  className="rep-input"
                  maxLength={40}
                />
              </label>

              <label className="block">
                <span className="text-[12px] font-bold text-[#A4AEA5] uppercase tracking-wider mb-1.5 block">
                  Age
                </span>
                <input
                  type="number"
                  min={13}
                  max={90}
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className="rep-input tabular-nums"
                />
              </label>
            </div>

            <div>
              <span className="text-[12px] font-bold text-[#A4AEA5] uppercase tracking-wider mb-2 block">
                Fitness experience
              </span>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'beginner', label: 'Beginner', desc: 'Starting fresh or returning' },
                  { id: 'intermediate', label: 'Intermediate', desc: 'Comfortable with basics' },
                ].map((opt) => {
                  const selected = form.fitness_level === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setForm({ ...form, fitness_level: opt.id })}
                      className={`p-4 text-left rounded-[16px] border transition-all ${
                        selected
                          ? 'bg-[#B7FF00]/12 border-[#B7FF00] text-[#F4F7F2]'
                          : 'rep-card text-[#A4AEA5] hover:border-white/20'
                      }`}
                    >
                      <p className="font-bold text-[14px] text-[#F4F7F2]">{opt.label}</p>
                      <p className="text-[11px] text-[#A4AEA5] mt-1 leading-snug">{opt.desc}</p>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-[26px] font-extrabold tracking-tight text-[#F4F7F2]">
                What feels right?
              </h2>
              <p className="text-[14px] text-[#A4AEA5] mt-1">
                Pick up to two goals and your realistic daily time window.
              </p>
            </div>

            <div>
              <span className="text-[12px] font-bold text-[#A4AEA5] uppercase tracking-wider mb-2 block">
                Primary goal
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {GOALS.map((g) => {
                  const selected = form.goals.includes(g.id)
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleGoal(g.id)}
                      className={`p-3.5 text-left rounded-[16px] border transition-all relative ${
                        selected
                          ? 'bg-[#B7FF00]/12 border-[#B7FF00]'
                          : 'rep-card hover:border-white/20'
                      }`}
                    >
                      {selected && (
                        <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-[#B7FF00] text-[#101800] flex items-center justify-center">
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                      )}
                      <p className="font-bold text-[13px] text-[#F4F7F2] pr-5">{g.label}</p>
                      <p className="text-[11px] text-[#A4AEA5] mt-1">{g.desc}</p>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <span className="text-[12px] font-bold text-[#A4AEA5] uppercase tracking-wider mb-2 block">
                Available workout time
              </span>
              <div className="grid grid-cols-4 gap-2">
                {TIMES.map((t) => {
                  const selected = form.available_time === t
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm({ ...form, available_time: t })}
                      className={`py-3.5 rounded-[14px] border font-extrabold text-[15px] tabular-nums transition-all ${
                        selected
                          ? 'bg-[#B7FF00] text-[#101800] border-[#B7FF00]'
                          : 'rep-card text-[#F4F7F2] hover:border-white/20'
                      }`}
                    >
                      {t}m
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-[26px] font-extrabold tracking-tight text-[#F4F7F2]">
                Your setup &amp; rhythm
              </h2>
              <p className="text-[14px] text-[#A4AEA5] mt-1">
                We&apos;ll match every session to what you actually have access to.
              </p>
            </div>

            <div>
              <span className="text-[12px] font-bold text-[#A4AEA5] uppercase tracking-wider mb-2 block">
                Equipment
              </span>
              <div className="grid grid-cols-3 gap-2">
                {EQUIPMENT.map((eq) => {
                  const selected = form.equipment === eq.id
                  return (
                    <button
                      key={eq.id}
                      type="button"
                      onClick={() => setForm({ ...form, equipment: eq.id })}
                      className={`p-3 rounded-[14px] border text-left transition-all ${
                        selected
                          ? 'bg-[#B7FF00]/12 border-[#B7FF00]'
                          : 'rep-card hover:border-white/20'
                      }`}
                    >
                      <Dumbbell className={`w-4 h-4 mb-2 ${selected ? 'text-[#B7FF00]' : 'text-[#A4AEA5]'}`} />
                      <p className="text-[12px] font-bold text-[#F4F7F2] leading-tight">{eq.label}</p>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <span className="text-[12px] font-bold text-[#A4AEA5] uppercase tracking-wider mb-2 block">
                Preferred workout days
              </span>
              <div className="flex items-center justify-between gap-1.5">
                {DAYS_OF_WEEK.map((d) => {
                  const selected = form.preferred_days.includes(d)
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDay(d)}
                      className={`flex-1 py-2.5 rounded-xl text-[12px] font-bold border transition-all ${
                        selected
                          ? 'bg-[#B7FF00] text-[#101800] border-[#B7FF00]'
                          : 'bg-white/[0.04] border-white/[0.09] text-[#A4AEA5]'
                      }`}
                    >
                      {d.slice(0, 2)}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <span className="text-[12px] font-bold text-[#A4AEA5] uppercase tracking-wider mb-2 block">
                Current activity level
              </span>
              <div className="space-y-2">
                {ACTIVITY_LEVELS.map((lvl) => {
                  const selected = form.activity_level === lvl.id
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setForm({ ...form, activity_level: lvl.id })}
                      className={`w-full px-4 py-3 rounded-[14px] border flex items-center justify-between transition-all ${
                        selected
                          ? 'bg-[#B7FF00]/12 border-[#B7FF00]'
                          : 'rep-card hover:border-white/20'
                      }`}
                    >
                      <div className="text-left">
                        <p className="text-[13px] font-bold text-[#F4F7F2]">{lvl.label}</p>
                        <p className="text-[11px] text-[#A4AEA5]">{lvl.desc}</p>
                      </div>
                      {selected && <Check className="w-4 h-4 text-[#B7FF00]" />}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="pt-6 space-y-2">
        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-400/30 text-[12px] text-red-200">
            {error}
          </div>
        )}
        {step < 3 ? (
          <button
            type="button"
            onClick={() => {
              if (step === 1 && !form.name.trim()) {
                setError('Please add your name or nickname to continue.')
                return
              }
              setError('')
              setStep((s) => s + 1)
            }}
            className="rep-btn-primary"
          >
            Continue
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCompleteOnboarding}
            disabled={submitting}
            className="rep-btn-primary"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Building your first workout...
              </>
            ) : (
              <>
                Build My Plan
                <Sparkles className="w-4 h-4" />
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
}
