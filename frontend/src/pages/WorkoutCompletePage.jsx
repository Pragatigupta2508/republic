import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Flame,
  Home,
  Share2,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react'
import { BadgeIcon } from '../components/BadgeIcon'
import { useApp } from '../context/AppContext'

export function WorkoutCompletePage() {
  const navigate = useNavigate()
  const { lastCompletion, squad, showToast } = useApp()
  const [shared, setShared] = useState(false)

  if (!lastCompletion) {
    return (
      <div className="py-16 text-center space-y-4 animate-fade-up">
        <p className="text-[16px] font-bold text-[#F4F7F2]">No recent session to celebrate yet.</p>
        <button onClick={() => navigate('/home')} className="rep-btn-primary max-w-[260px] mx-auto">
          Go to Dashboard
        </button>
      </div>
    )
  }

  const handleShare = () => {
    setShared(true)
    showToast(
      squad
        ? `Shared with ${squad.squad_name}! +${lastCompletion.squad_contribution_minutes} min added.`
        : 'Achievement copied to share!',
    )
  }

  return (
    <div className="space-y-5 pt-4 animate-pop-in">
      {/* Hero celebration */}
      <div className="text-center space-y-3 py-4">
        <div
          className="w-20 h-20 rounded-[26px] mx-auto flex items-center justify-center animate-pulse-glow"
          style={{ background: '#B7FF00' }}
        >
          <CheckCircle2 className="w-10 h-10 text-[#101800]" strokeWidth={2.6} />
        </div>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#B7FF00]">
          Session Complete
        </p>
        <h1 className="text-[28px] leading-[1.12] font-extrabold tracking-tight text-[#F4F7F2]">
          {lastCompletion.celebration_message || "You showed up today. That's a win."}
        </h1>
        <p className="text-[14px] text-[#A4AEA5]">
          {lastCompletion.workout?.workout_title}
        </p>
      </div>

      {/* Stat Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rep-card p-4 text-center">
          <Zap className="w-5 h-5 text-[#B7FF00] mx-auto mb-1.5" />
          <p className="text-[28px] font-extrabold text-[#F4F7F2] tabular-nums leading-none">
            +{lastCompletion.xp_earned}
          </p>
          <p className="text-[12px] text-[#A4AEA5] mt-1">XP Earned</p>
        </div>
        <div className="rep-card p-4 text-center">
          <Flame className="w-5 h-5 text-[#B7FF00] mx-auto mb-1.5" />
          <p className="text-[28px] font-extrabold text-[#F4F7F2] tabular-nums leading-none">
            {lastCompletion.current_streak}d
          </p>
          <p className="text-[12px] text-[#A4AEA5] mt-1">Active Streak</p>
        </div>
        <div className="rep-card p-4 text-center">
          <p className="text-[26px] font-extrabold text-[#F4F7F2] tabular-nums leading-none">
            {lastCompletion.workout?.duration}m
          </p>
          <p className="text-[12px] text-[#A4AEA5] mt-1">Duration</p>
        </div>
        <div className="rep-card p-4 text-center">
          <p className="text-[26px] font-extrabold text-[#F4F7F2] tabular-nums leading-none">
            {lastCompletion.workout?.exercises?.filter((e) => e.completed).length ||
              lastCompletion.workout?.exercises?.length ||
              0}
          </p>
          <p className="text-[12px] text-[#A4AEA5] mt-1">Exercises Done</p>
        </div>
      </div>

      {/* Squad contribution card */}
      {lastCompletion.squad_contribution_minutes > 0 && (
        <div className="rep-card-glow p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#B7FF00]/15 border border-[#B7FF00]/30 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-[#B7FF00]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-bold text-[#F4F7F2]">
              {lastCompletion.mission_completed
                ? 'Squad Mission Completed!'
                : `+${lastCompletion.squad_contribution_minutes} min added to Squad Mission`}
            </p>
            <p className="text-[12px] text-[#A4AEA5] mt-0.5">
              {squad?.squad_name || 'Your squad'} is now at{' '}
              <span className="text-[#B7FF00] font-bold tabular-nums">
                {lastCompletion.mission_progress_pct ?? squad?.mission?.completion_pct ?? 0}%
              </span>{' '}
              of this week&apos;s target.
            </p>
          </div>
        </div>
      )}

      {/* Newly unlocked achievements */}
      {lastCompletion.new_achievements?.length > 0 && (
        <div className="rep-card p-4 space-y-3">
          <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-[#B7FF00]">
            <Sparkles className="w-4 h-4" />
            New Achievement Unlocked
          </div>
          {lastCompletion.new_achievements.map((ach) => (
            <div key={ach.achievement_type} className="flex items-center gap-3">
              <BadgeIcon icon={ach.icon} unlocked size="sm" />
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-[#F4F7F2]">{ach.title}</p>
                <p className="text-[12px] text-[#A4AEA5]">{ach.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Weekly summary */}
      <div className="rep-card p-4 flex items-center justify-between">
        <div>
          <p className="text-[12px] text-[#A4AEA5]">Updated Weekly Activity</p>
          <p className="text-[18px] font-extrabold text-[#F4F7F2] tabular-nums mt-0.5">
            {lastCompletion.weekly_active_minutes} active min
          </p>
        </div>
        <div className="text-right">
          <p className="text-[12px] text-[#A4AEA5]">Sessions this week</p>
          <p className="text-[18px] font-extrabold text-[#B7FF00] tabular-nums mt-0.5">
            {lastCompletion.weekly_workouts_completed}
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={handleShare}
          className="rep-btn-primary"
        >
          <Share2 className="w-4 h-4" />
          {shared ? 'Shared with Squad!' : 'Share Achievement with Squad'}
        </button>
        <button
          type="button"
          onClick={() => navigate('/home')}
          className="rep-btn-secondary"
        >
          <Home className="w-4 h-4" />
          Back to Dashboard
        </button>
      </div>
    </div>
  )
}
