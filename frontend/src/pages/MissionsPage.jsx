import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  Flag,
  Loader2,
  Plus,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { ModalPortal } from '../components/ModalPortal'
import { ProgressRing } from '../components/ProgressRing'
import { useApp } from '../context/AppContext'
import { contributeMissionApi, createMissionApi, getApiError } from '../services/api'

export function MissionsPage() {
  const navigate = useNavigate()
  const { user, squad, refreshAll, showToast } = useApp()
  const [contributing, setContributing] = useState(false)
  const [minutesInput, setMinutesInput] = useState(15)
  const [showNewMission, setShowNewMission] = useState(false)
  const [newTitle, setNewTitle] = useState('THE 150-MINUTE MOMENTUM WEEK')
  const [newTarget, setNewTarget] = useState(150)

  const mission = squad?.mission

  const handleContribute = async (mins) => {
    if (!mission || !user) return
    setContributing(true)
    try {
      const updated = await contributeMissionApi(mission.mission_id, {
        user_id: user.user_id,
        minutes: mins,
        note: `checked in +${mins} active min directly to the squad mission.`,
      })
      await refreshAll()
      showToast(
        updated.is_completed
          ? 'Mission complete! Your squad crushed it together!'
          : `Added +${mins} min to ${mission.mission_title}!`,
      )
    } catch (err) {
      showToast(getApiError(err), 'error')
    } finally {
      setContributing(false)
    }
  }

  const handleLaunchNew = async (e) => {
    e.preventDefault()
    if (!squad) return
    setContributing(true)
    try {
      await createMissionApi({
        squad_id: squad.squad_id,
        mission_title: newTitle.trim() || 'WEEKLY SQUAD MISSION',
        target_minutes: Number(newTarget) || 120,
        duration_days: 7,
      })
      await refreshAll()
      setShowNewMission(false)
      showToast('New weekly squad mission launched!')
    } catch (err) {
      showToast(getApiError(err), 'error')
    } finally {
      setContributing(false)
    }
  }

  if (!squad || !mission) {
    return (
      <div className="space-y-4 animate-fade-up pt-4">
        <button
          type="button"
          onClick={() => navigate('/squads')}
          className="rep-chip"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Squads
        </button>
        <div className="rep-card p-6 text-center space-y-3">
          <Flag className="w-8 h-8 text-[#B7FF00] mx-auto" />
          <p className="text-[16px] font-bold text-[#F4F7F2]">No active squad mission yet</p>
          <p className="text-[13px] text-[#A4AEA5]">Join or create a squad first to unlock weekly team missions.</p>
          <button onClick={() => navigate('/squads')} className="rep-btn-primary">
            Open Squads
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/squads')}
          className="w-9 h-9 rounded-xl border border-white/10 bg-white/[0.04] flex items-center justify-center text-[#F4F7F2]"
          aria-label="Back to squads"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <span className="rep-chip-lime">
          <Flag className="w-3 h-3" />
          Squad Mission
        </span>
        <button
          type="button"
          onClick={() => setShowNewMission(true)}
          className="w-9 h-9 rounded-xl border border-white/10 bg-white/[0.04] flex items-center justify-center text-[#B7FF00]"
          aria-label="New mission"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Celebration Banner when Completed */}
      {mission.is_completed && (
        <div className="rep-card-glow p-4 flex items-center gap-3 animate-pop-in">
          <div className="w-11 h-11 rounded-2xl bg-[#B7FF00] text-[#101800] flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[14px] font-extrabold text-[#B7FF00]">Mission Accomplished!</p>
            <p className="text-[12px] text-[#F4F7F2] mt-0.5">
              {squad.squad_name} crossed {mission.target_minutes} combined active minutes together!
            </p>
          </div>
        </div>
      )}

      {/* Hero Mission Progress Card */}
      <section className="rep-card-glow p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5]">
              {squad.squad_name}
            </p>
            <h1 className="text-[20px] font-extrabold tracking-tight text-[#F4F7F2] leading-tight mt-1">
              {mission.mission_title}
            </h1>
            <div className="flex items-center gap-2 text-[12px] text-[#A4AEA5] mt-2">
              <Calendar className="w-3.5 h-3.5 text-[#B7FF00]" />
              <span>{mission.days_remaining} days remaining</span>
            </div>
          </div>
          <ProgressRing
            value={mission.completion_pct}
            size={84}
            strokeWidth={7}
            label={`${Math.round(mission.completion_pct)}%`}
            sublabel="done"
          />
        </div>

        {/* Minutes bar */}
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[28px] font-extrabold text-[#F4F7F2] tabular-nums leading-none">
              {mission.completed_minutes}
              <span className="text-[14px] text-[#A4AEA5] font-semibold">
                {' '}
                / {mission.target_minutes} min
              </span>
            </span>
            <span className="text-[12px] font-bold text-[#B7FF00] tabular-nums">
              {mission.remaining_minutes === 0 ? 'Goal hit!' : `${mission.remaining_minutes}m left`}
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-white/[0.08] overflow-hidden">
            <div
              className="h-full bg-[#B7FF00] rounded-full transition-all duration-700"
              style={{ width: `${mission.completion_pct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Quick Contribute Action */}
      <section className="rep-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[14px] font-bold text-[#F4F7F2]">Log Extra Active Minutes</h2>
            <p className="text-[11px] text-[#A4AEA5]">Walks, stretches, or workouts all count for the team.</p>
          </div>
          <Sparkles className="w-4 h-4 text-[#B7FF00] shrink-0" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[10, 15, 20].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMinutesInput(m)}
              className={`py-2.5 rounded-xl text-[13px] font-extrabold border tabular-nums ${
                minutesInput === m
                  ? 'bg-[#B7FF00]/15 border-[#B7FF00] text-[#B7FF00]'
                  : 'bg-white/[0.04] border-white/10 text-[#F4F7F2]'
              }`}
            >
              +{m} min
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => handleContribute(minutesInput)}
          disabled={contributing}
          className="rep-btn-primary"
        >
          {contributing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            `Contribute +${minutesInput} min to Mission`
          )}
        </button>
      </section>

      {/* Member Contributions (non-competitive supportive layout) */}
      <section className="space-y-2.5">
        <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#A4AEA5] px-1">
          Everyone&apos;s Contribution
        </h3>
        <div className="rep-card p-4 space-y-3.5">
          {(mission.member_contributions || []).map((c) => {
            const sharePct = Math.min(
              100,
              Math.round((c.minutes / Math.max(1, mission.target_minutes)) * 100),
            )
            const isMe = c.user_id === user?.user_id
            return (
              <div key={c.user_id} className="space-y-1.5">
                <div className="flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-extrabold ${
                        isMe ? 'bg-[#B7FF00] text-[#101800]' : 'bg-[#213023] text-[#F4F7F2]'
                      }`}
                    >
                      {c.avatar_initials}
                    </span>
                    <span className="font-bold text-[#F4F7F2]">
                      {c.name} {isMe && <span className="text-[#B7FF00] text-[11px]">(You)</span>}
                    </span>
                  </div>
                  <span className="font-extrabold text-[#F4F7F2] tabular-nums">
                    {c.minutes}m{' '}
                    <span className="text-[11px] font-medium text-[#A4AEA5]">({sharePct}%)</span>
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      isMe ? 'bg-[#B7FF00]' : 'bg-[#B7FF00]/55'
                    }`}
                    style={{ width: `${Math.max(4, sharePct)}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Launch New Mission Modal */}
      {showNewMission && (
        <ModalPortal onClose={() => setShowNewMission(false)}>
          <form
            onSubmit={handleLaunchNew}
            className="w-full max-w-[400px] rep-card-glow p-5 space-y-4 animate-pop-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-extrabold text-[#F4F7F2]">New Weekly Mission</h3>
              <button
                type="button"
                onClick={() => setShowNewMission(false)}
                className="text-[12px] font-bold text-[#A4AEA5]"
              >
                Close
              </button>
            </div>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5] block mb-1">
                Mission title
              </span>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="rep-input"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5] block mb-1">
                Target minutes (combined)
              </span>
              <input
                type="number"
                min={30}
                max={600}
                value={newTarget}
                onChange={(e) => setNewTarget(e.target.value)}
                className="rep-input tabular-nums"
              />
            </label>
            <button type="submit" disabled={contributing} className="rep-btn-primary">
              Launch Mission
            </button>
          </form>
        </ModalPortal>
      )}
    </div>
  )
}
