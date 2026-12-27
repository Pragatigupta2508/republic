import React from 'react'
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'

export function Toast() {
  const { toast } = useApp()
  if (!toast) return null

  const isError = toast.tone === 'error'
  const Icon = isError ? AlertCircle : toast.tone === 'success' ? CheckCircle2 : Sparkles

  return (
    <div className="fixed top-4 left-0 right-0 z-[60] flex justify-center px-4 pointer-events-none">
      <div
        className={`w-full max-w-[390px] flex items-center gap-2.5 px-4 py-3 rounded-2xl border backdrop-blur-xl text-[13px] font-semibold shadow-2xl animate-pop-in ${
          isError
            ? 'bg-[#261111]/95 border-red-400/35 text-red-100'
            : 'bg-[#101911]/95 border-[#B7FF00]/35 text-[#F4F7F2]'
        }`}
      >
        <Icon className={`w-4 h-4 shrink-0 ${isError ? 'text-red-300' : 'text-[#B7FF00]'}`} />
        <span>{toast.message}</span>
      </div>
    </div>
  )
}
