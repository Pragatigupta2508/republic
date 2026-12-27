import React from 'react'
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Clock, Flame, Trophy, Zap } from 'lucide-react'
import { BadgeIcon } from '../components/BadgeIcon'
import { LoadingState } from '../components/LoadingState'
import { useApp } from '../context/AppContext'
import { formatShortDate } from '../utils/formatters'

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl bg-[#0D140F] border border-[#B7FF00]/35 px-3 py-2 text-[12px] shadow-xl">
      <p className="font-bold text-[#F4F7F2]">{label}</p>
      <p className="text-[#B7FF00] font-extrabold tabular-nums">{payload[0].value} min</p>
    </div>
  )
}

export function ProgressPage() {
  const { progress, achievements } = useApp()

  if (!progress) return <LoadingState label="Loading your stats..." />

  const chartData = progress.weekly_chart || []
  const maxMin = Math.max(20, ...chartData.map((d) => d.minutes || 0))

  return (
    <div className="space-y-5 animate-fade-up">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B7FF00]">
          Momentum &amp; Wins
        </p>
        <h1 className="text-[26px] font-extrabold tracking-tight text-[#F4F7F2] mt-0.5">
          Progress
        </h1>
        <p className="text-[13px] text-[#A4AEA5]">Every minute counts toward your long game.</p>
      </header>

      {/* Level / XP card */}
      <section className="rep-card-glow p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B7FF00]">
              Level {progress.level}
            </span>
            <p className="text-[28px] font-extrabold text-[#F4F7F2] tabular-nums leading-tight">
              {progress.total_xp}{' '}
              <span className="text-[14px] text-[#A4AEA5] font-semibold">XP</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#B7FF00]/15 border border-[#B7FF00]/30 flex items-center justify-center">
            <Zap className="w-6 h-6 text-[#B7FF00]" />
          </div>
        </div>
        <div className="space-y-1">
          <div className="w-full h-2.5 rounded-full bg-white/[0.08] overflow-hidden">
            <div
              className="h-full bg-[#B7FF00] rounded-full transition-all duration-700"
              style={{ width: `${progress.level_progress_pct}%` }}
            />
          </div>
          <p className="text-[11px] text-[#A4AEA5] text-right tabular-nums">
            {progress.xp_to_next_level} XP to Level {progress.level + 1}
          </p>
        </div>
      </section>

      {/* 3-stat strip */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="rep-card p-3.5 text-center">
          <Clock className="w-4 h-4 text-[#B7FF00] mx-auto mb-1" />
          <p className="text-[20px] font-extrabold text-[#F4F7F2] tabular-nums leading-none">
            {progress.total_active_minutes}
          </p>
          <p className="text-[10px] font-semibold text-[#A4AEA5] mt-1">Total Min</p>
        </div>
        <div className="rep-card p-3.5 text-center">
          <Flame className="w-4 h-4 text-[#B7FF00] mx-auto mb-1" />
          <p className="text-[20px] font-extrabold text-[#F4F7F2] tabular-nums leading-none">
            {progress.current_streak}d
          </p>
          <p className="text-[10px] font-semibold text-[#A4AEA5] mt-1">Streak</p>
        </div>
        <div className="rep-card p-3.5 text-center">
          <Trophy className="w-4 h-4 text-[#B7FF00] mx-auto mb-1" />
          <p className="text-[20px] font-extrabold text-[#F4F7F2] tabular-nums leading-none">
            {progress.longest_streak}d
          </p>
          <p className="text-[10px] font-semibold text-[#A4AEA5] mt-1">Best Streak</p>
        </div>
      </section>

      {/* Weekly Activity Chart */}
      <section className="rep-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-bold text-[#F4F7F2]">Weekly Activity</h2>
            <p className="text-[11px] text-[#A4AEA5]">Active minutes over the last 7 days</p>
          </div>
          <span className="rep-chip-lime tabular-nums">
            {progress.weekly_active_minutes} min
          </span>
        </div>

        <div className="h-[180px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#A4AEA5', fontSize: 11, fontWeight: 600 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                domain={[0, maxMin + 5]}
                tick={{ fill: '#6E7870', fontSize: 10 }}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(183,255,0,0.06)' }} />
              <Bar dataKey="minutes" radius={[8, 8, 4, 4]} maxBarSize={28}>
                {chartData.map((entry, idx) => (
                  <Cell
                    key={idx}
                    fill={entry.minutes > 0 ? '#B7FF00' : 'rgba(255,255,255,0.08)'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Achievements */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#A4AEA5]">
            Achievements
          </h2>
          <span className="text-[12px] font-bold text-[#B7FF00] tabular-nums">
            {progress.achievements_unlocked} / {progress.achievements_total}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {achievements.map((ach) => (
            <div
              key={ach.achievement_type}
              className={`p-3.5 rounded-[16px] border flex items-center gap-3 ${
                ach.unlocked
                  ? 'rep-card border-[#B7FF00]/25'
                  : 'bg-white/[0.02] border-white/[0.06] opacity-65'
              }`}
            >
              <BadgeIcon icon={ach.icon} unlocked={ach.unlocked} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[14px] font-bold text-[#F4F7F2] truncate">{ach.title}</p>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      ach.unlocked
                        ? 'bg-[#B7FF00]/15 text-[#B7FF00]'
                        : 'bg-white/[0.05] text-[#A4AEA5]'
                    }`}
                  >
                    {ach.unlocked ? 'Unlocked' : `+${ach.xp_bonus} XP`}
                  </span>
                </div>
                <p className="text-[11px] text-[#A4AEA5] mt-0.5 leading-snug">
                  {ach.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Completion History */}
      <section className="space-y-2.5">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#A4AEA5] px-1">
          Recent History
        </h2>
        <div className="rep-card divide-y divide-white/[0.06]">
          {(progress.recent_history || []).length === 0 ? (
            <p className="p-5 text-center text-[13px] text-[#A4AEA5]">
              Complete your first workout to start building history.
            </p>
          ) : (
            progress.recent_history.map((h) => (
              <div key={h.workout_id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#F4F7F2] truncate">{h.workout_title}</p>
                  <p className="text-[11px] text-[#A4AEA5]">
                    {h.difficulty} · {formatShortDate(h.completed_at)}
                    {h.is_comeback ? ' · Comeback' : ''}
                  </p>
                </div>
                <span className="text-[14px] font-extrabold text-[#B7FF00] tabular-nums shrink-0">
                  {h.duration}m
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
