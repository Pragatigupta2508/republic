import React from 'react'
import { Award, Flag, Flame, RefreshCw, Sparkles, Trophy, Users } from 'lucide-react'

const ICON_MAP = {
  Sparkles,
  RefreshCw,
  Users,
  Flame,
  Trophy,
  Flag,
}

export function BadgeIcon({ icon, unlocked = true, size = 'md' }) {
  const Icon = ICON_MAP[icon] || Award
  const dim = size === 'sm' ? 'w-9 h-9 rounded-xl' : 'w-11 h-11 rounded-2xl'
  const iconDim = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'
  return (
    <div
      className={`${dim} flex items-center justify-center shrink-0 transition-all ${
        unlocked
          ? 'bg-[#B7FF00]/15 border border-[#B7FF00]/35 text-[#B7FF00]'
          : 'bg-white/[0.04] border border-white/[0.09] text-[#A4AEA5]/50'
      }`}
    >
      <Icon className={iconDim} />
    </div>
  )
}
