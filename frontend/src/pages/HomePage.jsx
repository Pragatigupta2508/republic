import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  HeartHandshake,
  Loader2,
  Play,
  SlidersHorizontal,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react'
import { BrandMark } from '../components/BrandMark'
import { ProgressRing } from '../components/ProgressRing'
import { useApp } from '../context/AppContext'
import { generateAIWorkout, getApiError } from '../services/api'
import {
  formatEquipment,
  formatTodayHeading,
  getDailyMotivation,
  getGreeting,
} from '../utils/formatters'

export function HomePage() {
  const navigate = useNavigate()
  const { user, progress, squad, activeWorkout, setActiveWorkout, showToast } = useApp()
  const [generating, setGenerating] = useState(false)

  const mission = squad?.mission
  const firstName = user?.name?.split(' ')[0] || 'Mover'
  const showComebackBanner = Boolean(progress?.comeback_needed || user?.comeback_mode_simulated)

  const handleStartToday = async () => {
    if (activeWorkout && !activeWorkout.completed) {
      navigate(`/workout/${activeWorkout.workout_id}`)
      return
    }
    setGenerating(true)
    try {
      const plan = await generateAIWorkout({
        user_id: user.user_id,
        available_time: user.available_time,
        equipment: user.equipment,
      })
      setActiveWorkout(plan)
      navigate(`/workout/${plan.workout_id}`)
    } catch (err) {
      showToast(getApiError(err), 'error')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold text-[#A4AEA5]">{formatTodayHeading()}</p>
          <h1 className="text-[26px] font-extrabold tracking-[-0.03em] text-[#F4F7F2] leading-tight mt-0.5">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-[13px] text-[#A4AEA5] mt-1">{getDailyMotivation()}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <BrandMark size="sm" />
          {user?.is_demo && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#B7FF00]/12 text-[#B7FF00] border border-[#B7FF00]/25">
              Demo
            </span>
          )}
        </div>
      </header>

      {/* Comeback Mode soft card (only when inactive or simulated) */}
      {showComebackBanner && (
        <Link
          to="/comeback"
          className="block rep-card-glow p-4 transition-transform active:scale-[0.99]"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#B7FF00]/15 border border-[#B7FF00]/30 flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5 text-[#B7FF00]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#B7FF00]">
                  Comeback Mode
                </p>
                <ChevronRight className="w-4 h-4 text-[#B7FF00]" />
              </div>
              <p className="text-[14px] font-bold text-[#F4F7F2] mt-0.5">
                Hey, it&apos;s okay. Progress isn&apos;t a straight line.
              </p>
              <p className="text-[12px] text-[#A4AEA5] mt-1">
                We prepared a gentle restart workout — zero guilt, progress intact.
              </p>
            </div>
          </div>
        </Link>
      )}

      {/* Hero: Today's Workout Card */}
      <section className="rep-card-glow p-5 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full blur-[48px] opacity-25"
          style={{ background: '#B7FF00' }}
        />

        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="rep-chip-lime">
            <Sparkles className="w-3 h-3" />
            Today&apos;s Workout
          </span>
          <span className="text-[11px] font-semibold text-[#A4AEA5]">
            {activeWorkout?.difficulty || 'Beginner'}
          </span>
        </div>

        <h2 className="text-[22px] font-extrabold tracking-tight text-[#F4F7F2] leading-tight">
          {activeWorkout && !activeWorkout.completed
            ? activeWorkout.workout_title
            : `${user?.equipment === 'dumbbells' ? 'Dumbbell ' : user?.equipment === 'full_gym' ? 'Gym ' : ''}Daily Full Body`}
        </h2>
        <p className="text-[13px] text-[#A4AEA5] mt-1.5 leading-snug">
          {activeWorkout && !activeWorkout.completed
            ? activeWorkout.subtitle || 'Adaptive beginner-friendly session built for your schedule.'
            : 'Ready for a fresh personalized session tailored to your energy today.'}
        </p>

        {/* Key metrics */}
        <div className="grid grid-cols-3 gap-2 my-4">
          <div className="rounded-xl bg-black/25 border border-white/[0.07] px-3 py-2.5">
            <div className="flex items-center gap-1 text-[#B7FF00] text-[11px] font-bold">
              <Clock className="w-3.5 h-3.5" />
              Time
            </div>
            <p className="text-[16px] font-extrabold text-[#F4F7F2] tabular-nums mt-0.5">
              {activeWorkout?.duration || user?.available_time || 20}m
            </p>
          </div>
          <div className="rounded-xl bg-black/25 border border-white/[0.07] px-3 py-2.5">
            <div className="flex items-center gap-1 text-[#B7FF00] text-[11px] font-bold">
              <Zap className="w-3.5 h-3.5" />
              Moves
            </div>
            <p className="text-[16px] font-extrabold text-[#F4F7F2] tabular-nums mt-0.5">
              {activeWorkout?.exercises?.length || 5}
            </p>
          </div>
          <div className="rounded-xl bg-black/25 border border-white/[0.07] px-3 py-2.5">
            <div className="flex items-center gap-1 text-[#B7FF00] text-[11px] font-bold">
              <Dumbbell className="w-3.5 h-3.5" />
              Gear
            </div>
            <p className="text-[12px] font-bold text-[#F4F7F2] mt-1 truncate">
              {formatEquipment(activeWorkout?.equipment || user?.equipment).replace('No equipment', 'None')}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleStartToday}
            disabled={generating}
            className="rep-btn-primary"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating workout...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                Start Today&apos;s Workout
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate(`/workout/${activeWorkout?.workout_id || 'new'}?adapt=1`)}
            className="rep-btn-secondary"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#A4AEA5]" />
            Adjust My Plan
          </button>
        </div>
      </section>

      {/* Streak + Weekly Progress strip */}
      <section className="grid grid-cols-2 gap-3">
        <div className="rep-card p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#A4AEA5]">Current Streak</span>
            <Flame className="w-4 h-4 text-[#B7FF00]" />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-[32px] font-extrabold text-[#F4F7F2] leading-none tabular-nums">
              {progress?.current_streak ?? 0}
            </span>
            <span className="text-[13px] font-semibold text-[#A4AEA5]">
              {(progress?.current_streak ?? 0) === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="text-[11px] text-[#A4AEA5] mt-2">
            Best: <span className="text-[#F4F7F2] font-bold tabular-nums">{progress?.longest_streak ?? 0}d</span> · Lv {progress?.level ?? 1}
          </p>
        </div>

        <Link
          to="/progress"
          className="rep-card p-4 flex items-center justify-between gap-2 hover:border-white/20 transition-colors"
        >
          <div className="min-w-0">
            <span className="text-[12px] font-semibold text-[#A4AEA5] block">Weekly Goal</span>
            <p className="text-[20px] font-extrabold text-[#F4F7F2] tabular-nums mt-1.5 leading-none">
              {progress?.weekly_workouts_completed ?? 0}
              <span className="text-[14px] text-[#A4AEA5] font-semibold">
                /{progress?.weekly_goal_sessions ?? 4}
              </span>
            </p>
            <p className="text-[11px] text-[#B7FF00] font-semibold mt-2 tabular-nums">
              {progress?.weekly_active_minutes ?? 0} min
            </p>
          </div>
          <ProgressRing value={progress?.weekly_completion_pct ?? 0} size={62} strokeWidth={6} />
        </Link>
      </section>

      {/* Squad & Weekly Mission Preview */}
      <section className="rep-card p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#B7FF00]" />
            <h3 className="text-[14px] font-bold text-[#F4F7F2]">
              {squad ? squad.squad_name : 'Join a Squad'}
            </h3>
          </div>
          <Link
            to={mission ? '/missions' : '/squads'}
            className="rep-pill"
          >
            {mission ? 'Mission' : 'Explore'}
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {mission ? (
          <div className="space-y-3">
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#B7FF00] truncate">
                  {mission.mission_title}
                </p>
                <p className="text-[12px] text-[#A4AEA5] mt-0.5">
                  {mission.is_completed
                    ? 'Target crushed together!'
                    : `${mission.remaining_minutes} min left · ${mission.days_remaining} days to go`}
                </p>
              </div>
              <span className="text-[18px] font-extrabold text-[#F4F7F2] tabular-nums shrink-0">
                {mission.completed_minutes}
                <span className="text-[12px] text-[#A4AEA5] font-semibold">/{mission.target_minutes}m</span>
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full bg-[#B7FF00] rounded-full transition-all duration-700"
                style={{ width: `${mission.completion_pct}%` }}
              />
            </div>

            {/* Avatar row + latest activity */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center -space-x-2">
                {(squad.members || []).slice(0, 4).map((m) => (
                  <div
                    key={m.user_id}
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-extrabold border-2 border-[#121B13] ${
                      m.is_current_user
                        ? 'bg-[#B7FF00] text-[#101800]'
                        : 'bg-[#223024] text-[#F4F7F2]'
                    }`}
                    title={m.name}
                  >
                    {m.avatar_initials}
                  </div>
                ))}
                {squad.member_count > 4 && (
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold bg-white/10 text-[#F4F7F2] border-2 border-[#121B13]">
                    +{squad.member_count - 4}
                  </div>
                )}
              </div>
              <p className="text-[11px] text-[#A4AEA5] truncate max-w-[62%] text-right">
                {squad.activity_feed?.[0]
                  ? `${squad.activity_feed[0].user_name.split(' ')[0]} ${squad.activity_feed[0].message}`
                  : `${squad.member_count} members moving`}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-[13px] text-[#A4AEA5]">
            Team up with 2–5 friends for shared weekly active-minute missions. Use join code{' '}
            <span className="text-[#B7FF00] font-bold">REP120</span> to jump in.
          </p>
        )}
      </section>

      {/* Comeback quick shortcut for reviewers when not currently triggered */}
      {!showComebackBanner && (
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] text-[#A4AEA5]">
            Missed a few days?
          </span>
          <Link to="/comeback" className="text-[12px] font-bold text-[#B7FF00] hover:underline flex items-center gap-1">
            Preview Comeback Mode
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  )
}
