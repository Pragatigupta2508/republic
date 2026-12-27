import React, { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { LoadingState } from './components/LoadingState'
import { AppProvider, useApp } from './context/AppContext'
import { MobileShell } from './layouts/MobileShell'
import { ComebackPage } from './pages/ComebackPage'
import { HomePage } from './pages/HomePage'
import { MissionsPage } from './pages/MissionsPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { ProfilePage } from './pages/ProfilePage'
import { ProgressPage } from './pages/ProgressPage'
import { SquadsPage } from './pages/SquadsPage'
import { WorkoutCompletePage } from './pages/WorkoutCompletePage'
import { WorkoutPage } from './pages/WorkoutPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname])
  return null
}

function AppRoutes() {
  const { user, bootLoading } = useApp()

  if (bootLoading) {
    return (
      <MobileShell showNav={false}>
        <LoadingState label="Starting REPUBLIC..." />
      </MobileShell>
    )
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          user ? (
            <Navigate to="/home" replace />
          ) : (
            <MobileShell showNav={false}>
              <OnboardingPage />
            </MobileShell>
          )
        }
      />

      {/* Focused flows without bottom nav */}
      <Route
        path="/workout/:workoutId"
        element={
          user ? (
            <MobileShell showNav={false}>
              <WorkoutPage />
            </MobileShell>
          ) : (
            <Navigate to="/" replace />
          )
        }
      />
      <Route
        path="/workout-complete"
        element={
          user ? (
            <MobileShell showNav={false}>
              <WorkoutCompletePage />
            </MobileShell>
          ) : (
            <Navigate to="/" replace />
          )
        }
      />

      {/* Main tabbed shell */}
      <Route element={user ? <MobileShell showNav /> : <Navigate to="/" replace />}>
        <Route path="/home" element={<HomePage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/squads" element={<SquadsPage />} />
        <Route path="/missions" element={<MissionsPage />} />
        <Route path="/comeback" element={<ComebackPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to={user ? '/home' : '/'} replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  )
}
