export const GOAL_LABELS = {
  general_fitness: 'General fitness',
  strength: 'Strength',
  flexibility: 'Flexibility',
  weight_management: 'Weight management',
}

export const EQUIPMENT_LABELS = {
  none: 'No equipment',
  dumbbells: 'Dumbbells',
  full_gym: 'Full gym',
}

export const LEVEL_LABELS = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
}

export const ACTIVITY_LABELS = {
  sedentary: 'Mostly seated',
  lightly_active: 'Lightly active',
  moderately_active: 'Moderately active',
}

export const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function formatGoal(goal) {
  return GOAL_LABELS[goal] || goal?.replace(/_/g, ' ') || 'General fitness'
}

export function formatEquipment(eq) {
  return EQUIPMENT_LABELS[eq] || eq?.replace(/_/g, ' ') || 'No equipment'
}

export function formatTodayHeading() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })
}

export function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function formatRelativeTime(iso) {
  if (!iso) return 'Recently'
  try {
    const dt = new Date(iso)
    const diffMs = Date.now() - dt.getTime()
    const mins = Math.floor(diffMs / 60000)
    if (mins < 2) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    const days = Math.floor(hrs / 24)
    if (days === 1) return 'Yesterday'
    return `${days}d ago`
  } catch {
    return 'Recently'
  }
}

export function formatShortDate(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return ''
  }
}

const DAILY_LINES = [
  'Small reps today keep the habit alive tomorrow.',
  'Consistency beats intensity every single week.',
  'Show up for 15–20 minutes. That is already a win.',
  'Every rep moves you forward — pace yourself.',
  'Your squad is rooting for you today.',
]

export function getDailyMotivation() {
  const dayIndex = new Date().getDay()
  return DAILY_LINES[dayIndex % DAILY_LINES.length]
}
