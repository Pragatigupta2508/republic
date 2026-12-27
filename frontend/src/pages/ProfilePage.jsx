import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Cpu,
  Database,
  Dumbbell,
  Edit3,
  Loader2,
  LogOut,
  RotateCcw,
  Target,
} from 'lucide-react'
import { ModalPortal } from '../components/ModalPortal'
import { useApp } from '../context/AppContext'
import { getApiError, updateUser } from '../services/api'
import {
  DAYS_OF_WEEK,
  formatEquipment,
  formatGoal,
} from '../utils/formatters'

export function ProfilePage() {
  const navigate = useNavigate()
  const { user, progress, health, refreshAll, handleResetDemo, signOutToWelcome, showToast } = useApp()

  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [form, setForm] = useState({
    name: user?.name || '',
    available_time: user?.available_time || 20,
    equipment: user?.equipment || 'none',
    fitness_level: user?.fitness_level || 'beginner',
    goals: user?.goals || ['general_fitness'],
    preferred_days: user?.preferred_days || ['Mon', 'Wed', 'Fri'],
  })

  const initials = (user?.name || 'RP')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await updateUser(user.user_id, {
        ...form,
        available_time: Number(form.available_time),
      })
      await refreshAll()
      setEditing(false)
      showToast('Profile preferences updated!')
    } catch (err) {
      showToast(getApiError(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  const onResetDemo = async () => {
    setResetting(true)
    try {
      await handleResetDemo()
      navigate('/home')
    } catch (err) {
      showToast(getApiError(err), 'error')
    } finally {
      setResetting(false)
    }
  }

  const toggleDay = (d) => {
    setForm((prev) => {
      const exists = prev.preferred_days.includes(d)
      if (exists && prev.preferred_days.length === 1) return prev
      return {
        ...prev,
        preferred_days: exists
          ? prev.preferred_days.filter((x) => x !== d)
          : [...prev.preferred_days, d],
      }
    })
  }

  return (
    <div className="space-y-5 animate-fade-up">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B7FF00]">
            Account &amp; Settings
          </p>
          <h1 className="text-[26px] font-extrabold tracking-tight text-[#F4F7F2] mt-0.5">
            Profile
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="rep-pill py-2"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Edit
        </button>
      </header>

      {/* Profile Hero */}
      <section className="rep-card-glow p-5 flex items-center gap-4">
        <div className="w-16 h-16 rounded-[20px] bg-[#B7FF00] text-[#101800] flex items-center justify-center text-[22px] font-extrabold shrink-0">
          {initials}
        </div>
        <div className="min-w-0">
          <h2 className="text-[20px] font-extrabold text-[#F4F7F2] truncate">{user?.name}</h2>
          <p className="text-[12px] text-[#A4AEA5] mt-0.5 capitalize">
            Age {user?.age} · {user?.fitness_level} · Lv {progress?.level ?? 1}
          </p>
          {user?.is_demo && (
            <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#B7FF00]/15 text-[#B7FF00] border border-[#B7FF00]/25">
              Interactive Demo Profile
            </span>
          )}
        </div>
      </section>

      {/* Personal Stats */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="rep-card p-3.5 text-center">
          <p className="text-[22px] font-extrabold text-[#F4F7F2] tabular-nums leading-none">
            {progress?.total_workouts ?? 0}
          </p>
          <p className="text-[10px] font-semibold text-[#A4AEA5] mt-1">Workouts</p>
        </div>
        <div className="rep-card p-3.5 text-center">
          <p className="text-[22px] font-extrabold text-[#B7FF00] tabular-nums leading-none">
            {progress?.total_active_minutes ?? 0}m
          </p>
          <p className="text-[10px] font-semibold text-[#A4AEA5] mt-1">Active Min</p>
        </div>
        <div className="rep-card p-3.5 text-center">
          <p className="text-[22px] font-extrabold text-[#F4F7F2] tabular-nums leading-none">
            {progress?.achievements_unlocked ?? 0}
          </p>
          <p className="text-[10px] font-semibold text-[#A4AEA5] mt-1">Badges</p>
        </div>
      </section>

      {/* Preferences */}
      <section className="rep-card p-4 space-y-3.5">
        <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#A4AEA5]">
          Training Preferences
        </h3>
        <div className="flex items-start gap-3">
          <Target className="w-4 h-4 text-[#B7FF00] mt-0.5 shrink-0" />
          <div>
            <p className="text-[12px] text-[#A4AEA5]">Goals</p>
            <p className="text-[14px] font-bold text-[#F4F7F2]">
              {(user?.goals || []).map(formatGoal).join(', ')}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Dumbbell className="w-4 h-4 text-[#B7FF00] mt-0.5 shrink-0" />
          <div>
            <p className="text-[12px] text-[#A4AEA5]">Equipment &amp; Default Duration</p>
            <p className="text-[14px] font-bold text-[#F4F7F2]">
              {formatEquipment(user?.equipment)} · {user?.available_time} min
            </p>
          </div>
        </div>
        <div>
          <p className="text-[12px] text-[#A4AEA5] mb-2">Preferred days</p>
          <div className="flex gap-1.5 flex-wrap">
            {DAYS_OF_WEEK.map((d) => {
              const active = (user?.preferred_days || []).includes(d)
              return (
                <span
                  key={d}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                    active
                      ? 'bg-[#B7FF00]/15 text-[#B7FF00] border border-[#B7FF00]/30'
                      : 'bg-white/[0.04] text-[#A4AEA5]/50'
                  }`}
                >
                  {d}
                </span>
              )
            })}
          </div>
        </div>
      </section>

      {/* Transparent System Status (AI & DB honesty) */}
      <section className="rep-card p-4 space-y-2.5">
        <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#A4AEA5]">
          Engine Transparency
        </h3>
        <div className="flex items-start gap-2.5 text-[12px]">
          <Cpu className="w-4 h-4 text-[#B7FF00] shrink-0 mt-0.5" />
          <p className="text-[#A4AEA5] leading-snug">
            <span className="text-[#F4F7F2] font-bold">Workout Engine:</span>{' '}
            {health?.ai?.using_external_llm
              ? `${health.ai.active_provider.toUpperCase()} (${health.ai.model})`
              : 'Deterministic rule-based fallback (set GEMINI_API_KEY or OPENAI_API_KEY on backend to enable live LLM).'}
          </p>
        </div>
        <div className="flex items-start gap-2.5 text-[12px]">
          <Database className="w-4 h-4 text-[#B7FF00] shrink-0 mt-0.5" />
          <p className="text-[#A4AEA5] leading-snug">
            <span className="text-[#F4F7F2] font-bold">Database Mode:</span>{' '}
            {health?.database_mode === 'mongodb'
              ? 'MongoDB Atlas / Local MongoDB connected'
              : 'Persistent local JSON document store (fallback mode)'}
          </p>
        </div>
      </section>

      {/* Actions */}
      <section className="space-y-2.5">
        <button
          type="button"
          onClick={onResetDemo}
          disabled={resetting}
          className="rep-btn-secondary"
        >
          {resetting ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#B7FF00]" />
          ) : (
            <RotateCcw className="w-4 h-4 text-[#B7FF00]" />
          )}
          Reset Demo Data
        </button>
        <button
          type="button"
          onClick={() => {
            signOutToWelcome()
            navigate('/')
          }}
          className="w-full py-3 rounded-[14px] text-[13px] font-semibold text-[#A4AEA5] hover:text-[#F4F7F2] flex items-center justify-center gap-2 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Switch Profile / Return to Welcome
        </button>
      </section>

      {/* Edit Modal */}
      {editing && (
        <ModalPortal onClose={() => setEditing(false)}>
          <form
            onSubmit={handleSave}
            className="w-full max-w-[400px] rep-card-glow p-5 space-y-4 animate-pop-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-extrabold text-[#F4F7F2]">Edit Profile</h3>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="text-[12px] font-bold text-[#A4AEA5]"
              >
                Close
              </button>
            </div>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5] block mb-1">
                Name
              </span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="rep-input"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5] block mb-1">
                  Time (min)
                </span>
                <select
                  value={form.available_time}
                  onChange={(e) => setForm({ ...form, available_time: Number(e.target.value) })}
                  className="rep-input bg-[#101812]"
                >
                  {[10, 20, 30, 45].map((m) => (
                    <option key={m} value={m}>
                      {m} minutes
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5] block mb-1">
                  Equipment
                </span>
                <select
                  value={form.equipment}
                  onChange={(e) => setForm({ ...form, equipment: e.target.value })}
                  className="rep-input bg-[#101812]"
                >
                  <option value="none">No equipment</option>
                  <option value="dumbbells">Dumbbells</option>
                  <option value="full_gym">Full gym</option>
                </select>
              </label>
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5] block mb-1.5">
                Preferred days
              </span>
              <div className="flex gap-1">
                {DAYS_OF_WEEK.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDay(d)}
                    className={`flex-1 py-2 rounded-lg text-[11px] font-bold border ${
                      form.preferred_days.includes(d)
                        ? 'bg-[#B7FF00] text-[#101800] border-[#B7FF00]'
                        : 'bg-white/[0.04] border-white/10 text-[#A4AEA5]'
                    }`}
                  >
                    {d.slice(0, 2)}
                  </button>
                ))}
              </div>
            </div>
            <button type="submit" disabled={saving} className="rep-btn-primary">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Preferences'}
            </button>
          </form>
        </ModalPortal>
      )}
    </div>
  )
}
