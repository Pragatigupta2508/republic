import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Copy,
  Flag,
  Loader2,
  Plus,
  UserPlus,
  Users,
} from 'lucide-react'
import { ModalPortal } from '../components/ModalPortal'
import { useApp } from '../context/AppContext'
import { createSquadApi, getApiError, joinSquadApi } from '../services/api'
import { formatRelativeTime } from '../utils/formatters'

export function SquadsPage() {
  const { user, squad, setSquad, refreshAll, showToast } = useApp()
  const [modal, setModal] = useState(null) // 'create' | 'join' | null
  const [squadName, setSquadName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [missionTitle, setMissionTitle] = useState('THE 120-MINUTE SQUAD CHALLENGE')
  const [submitting, setSubmitting] = useState(false)

  const handleCopyCode = () => {
    if (!squad?.join_code) return
    navigator.clipboard?.writeText(squad.join_code).catch(() => {})
    showToast(`Copied join code ${squad.join_code}!`)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!squadName.trim()) return
    setSubmitting(true)
    try {
      const created = await createSquadApi({
        squad_name: squadName.trim(),
        user_id: user.user_id,
        mission_title: missionTitle.trim() || 'THE 120-MINUTE SQUAD CHALLENGE',
        target_minutes: 120,
      })
      setSquad(created)
      await refreshAll()
      setModal(null)
      setSquadName('')
      showToast(`Created ${created.squad_name}! Share code ${created.join_code}.`)
    } catch (err) {
      showToast(getApiError(err), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleJoin = async (e) => {
    e.preventDefault()
    if (!joinCode.trim()) return
    setSubmitting(true)
    try {
      const joined = await joinSquadApi({
        join_code: joinCode.trim().toUpperCase(),
        user_id: user.user_id,
      })
      setSquad(joined)
      await refreshAll()
      setModal(null)
      setJoinCode('')
      showToast(`Joined ${joined.squad_name}!`)
    } catch (err) {
      showToast(getApiError(err), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <header className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B7FF00]">
            Social Accountability
          </p>
          <h1 className="text-[26px] font-extrabold tracking-tight text-[#F4F7F2] mt-0.5">
            Squads
          </h1>
          <p className="text-[13px] text-[#A4AEA5]">Collective progress, zero comparison stress.</p>
        </div>
        <div className="flex items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setModal('join')}
            className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-[#F4F7F2] hover:bg-white/[0.1]"
            title="Join squad"
            aria-label="Join squad"
          >
            <UserPlus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setModal('create')}
            className="rep-pill py-2"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>
        </div>
      </header>

      {!squad ? (
        <section className="rep-card-glow p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#B7FF00]/12 border border-[#B7FF00]/30 flex items-center justify-center mx-auto">
            <Users className="w-7 h-7 text-[#B7FF00]" />
          </div>
          <div>
            <h2 className="text-[19px] font-extrabold text-[#F4F7F2]">Move better with a crew</h2>
            <p className="text-[13px] text-[#A4AEA5] mt-1 leading-relaxed">
              Join a small accountability group with a code (try <span className="text-[#B7FF00] font-bold">REP120</span>) or start your own.
            </p>
          </div>
          <div className="space-y-2.5">
            <button type="button" onClick={() => setModal('join')} className="rep-btn-primary">
              <UserPlus className="w-4 h-4" />
              Join with Code
            </button>
            <button type="button" onClick={() => setModal('create')} className="rep-btn-secondary">
              <Plus className="w-4 h-4" />
              Create a Squad
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Squad Overview Card */}
          <section className="rep-card-glow p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[22px] font-extrabold text-[#F4F7F2] leading-tight">
                  {squad.squad_name}
                </h2>
                <p className="text-[12px] text-[#A4AEA5] mt-1">
                  {squad.member_count} members ·{' '}
                  <span className="text-[#B7FF00] font-bold tabular-nums">
                    {squad.total_weekly_minutes} collective min
                  </span>{' '}
                  this week
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/30 border border-white/15 text-[12px] font-extrabold text-[#B7FF00] tracking-wider hover:border-[#B7FF00]/50"
              >
                {squad.join_code}
                <Copy className="w-3 h-3" />
              </button>
            </div>

            {/* Active mission shortcut */}
            {squad.mission && (
              <Link
                to="/missions"
                className="block p-3.5 rounded-2xl bg-black/30 border border-white/[0.09] hover:border-[#B7FF00]/35 transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B7FF00]">
                    <Flag className="w-3.5 h-3.5" />
                    Shared Mission
                  </span>
                  <span className="text-[12px] font-extrabold text-[#F4F7F2] tabular-nums">
                    {Math.round(squad.mission.completion_pct)}%
                  </span>
                </div>
                <p className="text-[14px] font-bold text-[#F4F7F2]">
                  {squad.mission.mission_title}
                </p>
                <div className="w-full h-2 rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full bg-[#B7FF00] rounded-full transition-all duration-700"
                    style={{ width: `${squad.mission.completion_pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#A4AEA5]">
                  <span className="tabular-nums">
                    {squad.mission.completed_minutes} / {squad.mission.target_minutes} min
                  </span>
                  <span className="flex items-center gap-1 text-[#B7FF00] font-bold">
                    Open mission <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            )}
          </section>

          {/* Members & Contributions */}
          <section className="space-y-2.5">
            <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#A4AEA5] px-1">
              Squad Members
            </h3>
            <div className="rep-card divide-y divide-white/[0.06]">
              {(squad.members || []).map((m) => (
                <div key={m.user_id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-extrabold shrink-0 ${
                        m.is_current_user
                          ? 'bg-[#B7FF00] text-[#101800]'
                          : 'bg-[#202E22] text-[#F4F7F2] border border-white/10'
                      }`}
                    >
                      {m.avatar_initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-bold text-[#F4F7F2] truncate">
                        {m.name} {m.is_current_user && <span className="text-[#B7FF00] text-[11px]">(You)</span>}
                      </p>
                      <p className="text-[11px] text-[#A4AEA5]">
                        {m.workouts_this_week} {m.workouts_this_week === 1 ? 'session' : 'sessions'} · {m.last_active}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[16px] font-extrabold text-[#F4F7F2] tabular-nums">
                      {m.weekly_minutes}m
                    </p>
                    <p className="text-[10px] font-semibold text-[#A4AEA5]">contributed</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Activity Feed */}
          <section className="space-y-2.5">
            <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#A4AEA5] px-1">
              Recent Activity
            </h3>
            <div className="rep-card p-4 space-y-3">
              {(squad.activity_feed || []).length === 0 ? (
                <p className="text-[13px] text-[#A4AEA5] text-center py-2">
                  Complete a workout to light up the squad feed!
                </p>
              ) : (
                squad.activity_feed.slice(0, 6).map((item) => (
                  <div key={item.activity_id} className="flex items-start justify-between gap-2 text-[12px]">
                    <p className="text-[#A4AEA5] leading-snug">
                      <span className="text-[#F4F7F2] font-bold">{item.user_name}</span>{' '}
                      {item.message}
                    </p>
                    <span className="text-[10px] text-[#A4AEA5]/70 shrink-0 mt-0.5">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      )}

      {/* Create / Join Modal */}
      {modal && (
        <ModalPortal onClose={() => setModal(null)}>
          <form
            onSubmit={modal === 'create' ? handleCreate : handleJoin}
            className="w-full max-w-[400px] rep-card-glow p-5 space-y-4 animate-pop-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-extrabold text-[#F4F7F2]">
                {modal === 'create' ? 'Create a Squad' : 'Join a Squad'}
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="text-[12px] font-bold text-[#A4AEA5]"
              >
                Close
              </button>
            </div>

            {modal === 'create' ? (
              <div className="space-y-3">
                <label className="block">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5] block mb-1">
                    Squad name
                  </span>
                  <input
                    type="text"
                    required
                    value={squadName}
                    onChange={(e) => setSquadName(e.target.value)}
                    placeholder="e.g. Hostel 4 Movers"
                    className="rep-input"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5] block mb-1">
                    Weekly shared mission
                  </span>
                  <input
                    type="text"
                    value={missionTitle}
                    onChange={(e) => setMissionTitle(e.target.value)}
                    className="rep-input"
                  />
                </label>
              </div>
            ) : (
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#A4AEA5] block mb-1">
                  Invite code
                </span>
                <input
                  type="text"
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="REP120"
                  className="rep-input uppercase tracking-widest font-bold"
                />
                <span className="text-[11px] text-[#A4AEA5] mt-1.5 block">
                  Demo squad code: <strong className="text-[#B7FF00]">REP120</strong>
                </span>
              </label>
            )}

            <button type="submit" disabled={submitting} className="rep-btn-primary">
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : modal === 'create' ? (
                'Create Squad'
              ) : (
                'Join Squad'
              )}
            </button>
          </form>
        </ModalPortal>
      )}
    </div>
  )
}
