import React from 'react'

export function BrandMark({ size = 'md', showTagline = false }) {
  const iconSize = size === 'lg' ? 'w-11 h-11 rounded-[14px]' : size === 'sm' ? 'w-7 h-7 rounded-[9px]' : 'w-9 h-9 rounded-[11px]'
  const textSize = size === 'lg' ? 'text-[28px]' : size === 'sm' ? 'text-[16px]' : 'text-[20px]'
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} flex items-center justify-center shrink-0`}
        style={{
          background: '#B7FF00',
          boxShadow: '0 0 24px rgba(183, 255, 0, 0.35)',
        }}
      >
        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="none" stroke="#101800" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 19V5h8a4 4 0 0 1 0 8H5" />
          <path d="m11 13 6 6" />
          <path d="m16 12 3-3" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className={`${textSize} font-extrabold tracking-[-0.04em] text-[#F4F7F2]`}>REPUBLIC</span>
        {showTagline && (
          <span className="text-[11px] font-medium text-[#A4AEA5] mt-1 tracking-[0.02em]">
            Every rep moves you forward.
          </span>
        )}
      </div>
    </div>
  )
}
