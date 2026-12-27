import axios from 'axios'

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')
const baseURL = rawApiUrl
  ? rawApiUrl.endsWith('/api')
    ? rawApiUrl
    : `${rawApiUrl}/api`
  : '/api'

export const api = axios.create({
  baseURL,
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export function getApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.detail) {
    return typeof error.response.data.detail === 'string'
      ? error.response.data.detail
      : fallback
  }
  if (error?.message === 'Network Error') {
    return 'Cannot reach the REPUBLIC backend server. Make sure FastAPI is running on port 8000.'
  }
  return error?.message || fallback
}

// Health & System
export const fetchHealth = () => api.get('/health').then((r) => r.data)

// Demo
export const bootstrapDemo = () => api.get('/demo/bootstrap').then((r) => r.data)
export const resetDemoData = () => api.post('/demo/reset').then((r) => r.data)
export const toggleComebackSimulation = (userId, enabled) =>
  api.post(`/demo/simulate-comeback/${userId}`, { enabled }).then((r) => r.data)

// Users
export const createUser = (payload) => api.post('/users', payload).then((r) => r.data)
export const fetchUser = (userId) => api.get(`/users/${userId}`).then((r) => r.data)
export const updateUser = (userId, payload) => api.put(`/users/${userId}`, payload).then((r) => r.data)

// Workouts
export const fetchUserWorkouts = (userId, limit = 15) =>
  api.get(`/workouts/user/${userId}?limit=${limit}`).then((r) => r.data)
export const fetchWorkout = (workoutId) => api.get(`/workouts/${workoutId}`).then((r) => r.data)
export const completeWorkoutApi = (workoutId, payload) =>
  api.post(`/workouts/${workoutId}/complete`, payload).then((r) => r.data)

// AI Personalization
export const fetchAIStatus = () => api.get('/ai/status').then((r) => r.data)
export const generateAIWorkout = (payload) => api.post('/ai/generate-workout', payload).then((r) => r.data)
export const adaptAIWorkout = (payload) => api.post('/ai/adapt-workout', payload).then((r) => r.data)
export const fetchComebackRecommendation = (payload) =>
  api.post('/ai/comeback-recommendation', payload).then((r) => r.data)

// Squads & Missions
export const fetchSquads = (userId) => api.get('/squads', { params: { user_id: userId } }).then((r) => r.data)
export const fetchSquad = (squadId, userId) =>
  api.get(`/squads/${squadId}`, { params: { user_id: userId } }).then((r) => r.data)
export const createSquadApi = (payload) => api.post('/squads', payload).then((r) => r.data)
export const joinSquadApi = (payload) => api.post('/squads/join', payload).then((r) => r.data)
export const fetchMission = (missionId) => api.get(`/missions/${missionId}`).then((r) => r.data)
export const createMissionApi = (payload) => api.post('/missions', payload).then((r) => r.data)
export const contributeMissionApi = (missionId, payload) =>
  api.post(`/missions/${missionId}/contribute`, payload).then((r) => r.data)

// Progress & Achievements
export const fetchProgress = (userId) => api.get(`/progress/${userId}`).then((r) => r.data)
export const fetchAchievements = (userId) => api.get(`/achievements/${userId}`).then((r) => r.data)
