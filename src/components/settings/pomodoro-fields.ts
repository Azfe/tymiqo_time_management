import type { PomodoroField } from '@/lib/validation/settings'

/** Fields of the Pomodoro settings form, shared with its skeleton. */
export const POMODORO_FIELDS: { name: PomodoroField; label: string }[] = [
  { name: 'focusMinutes', label: 'Foco (min)' },
  { name: 'shortBreakMinutes', label: 'Descanso corto (min)' },
  { name: 'longBreakMinutes', label: 'Descanso largo (min)' },
  { name: 'longBreakInterval', label: 'Descanso largo cada (bloques)' },
]
