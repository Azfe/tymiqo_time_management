import type { GoalField } from '@/lib/validation/settings'

/** Fields of the goals form, shared with its skeleton. */
export const GOAL_FIELDS: { name: GoalField; label: string }[] = [
  { name: 'dailyGoalHours', label: 'Objetivo diario (horas)' },
  { name: 'weeklyGoalHours', label: 'Objetivo semanal (horas)' },
]
