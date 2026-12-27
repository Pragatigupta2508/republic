import React from 'react'
import { Loader2 } from 'lucide-react'

export function LoadingState({ label = 'Loading your space...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center animate-fade-up">
      <div className="w-12 h-12 rounded-2xl bg-[#B7FF00]/10 border border-[#B7FF00]/25 flex items-center justify-center mb-4">
        <Loader2 className="w-6 h-6 text-[#B7FF00] animate-spin" />
      </div>
      <p className="text-[14px] font-medium text-[#A4AEA5]">{label}</p>
    </div>
  )
}
