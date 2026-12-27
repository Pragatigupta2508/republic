import React from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { BarChart3, Home, User, Users } from 'lucide-react'
import { Toast } from '../components/Toast'

const NAV_ITEMS = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/progress', label: 'Progress', icon: BarChart3 },
  { to: '/squads', label: 'Squads', icon: Users },
  { to: '/profile', label: 'Profile', icon: User },
]

export function MobileShell({ showNav = true, children }) {
  return (
    <div className="min-h-screen w-full bg-[#030404] flex justify-center sm:py-5 sm:px-4">
      {/* Ambient subtle lime glow visible behind phone frame on desktop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden hidden sm:block">
        <div
          className="absolute top-[-140px] left-1/2 -translate-x-1/2 w-[560px] h-[360px] rounded-full blur-[120px] opacity-30"
          style={{ background: '#1B3314' }}
        />
      </div>

      {/* Centered mobile application shell (~430px max width) */}
      <div className="rep-shell relative w-full max-w-[430px] min-h-screen sm:min-h-[820px] sm:rounded-[34px] sm:border sm:border-white/[0.09] sm:shadow-[0_32px_90px_-16px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden">
        <Toast />

        <main className={`flex-1 w-full px-4 pt-5 ${showNav ? 'pb-28' : 'pb-8'}`}>
          {children || <Outlet />}
        </main>

        {showNav && (
          <nav
            aria-label="Primary Navigation"
            className="fixed sm:sticky bottom-3 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:mx-4 z-40 w-[calc(100%-28px)] max-w-[398px] sm:w-auto"
          >
            <div className="rep-nav-glass rounded-[22px] px-2 py-2 flex items-center justify-between gap-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex-1 flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-[16px] text-[11px] font-bold transition-all duration-200 ${
                      isActive
                        ? 'bg-[#B7FF00] text-[#101800] shadow-[0_6px_18px_-4px_rgba(183,255,0,0.45)]'
                        : 'text-[#A4AEA5] hover:text-[#F4F7F2] hover:bg-white/[0.04]'
                    }`
                  }
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={2.4} />
                  <span className="leading-none">{label}</span>
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </div>
    </div>
  )
}
