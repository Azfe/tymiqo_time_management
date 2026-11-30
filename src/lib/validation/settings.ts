import { z } from 'zod'

export const DEFAULT_TIMEZONE = 'Europe/Madrid'

/** Default Pomodoro durations (RF-10), the same as the database defaults. */
export const POMODORO_DEFAULTS = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
} as const

export type PomodoroField = keyof typeof POMODORO_DEFAULTS

/** Inclusive limits, matching the `check` constraints of `user_settings`. */
export const POMODORO_LIMITS: Record<
  PomodoroField,
  { min: number; max: number }
> = {
  focusMinutes: { min: 5, max: 120 },
  shortBreakMinutes: { min: 1, max: 30 },
  longBreakMinutes: { min: 5, max: 60 },
  longBreakInterval: { min: 2, max: 10 },
}

/**
 * Whole number within the field's limits. An empty number input arrives as
 * `NaN` (React Hook Form `valueAsNumber`), which is rejected as missing.
 */
function boundedInteger(field: PomodoroField, unit: 'minutos' | 'bloques') {
  const { min, max } = POMODORO_LIMITS[field]
  const rangeMessage = `Entre ${min} y ${max} ${unit}`
  return z
    .number({ error: 'Escribe un número' })
    .int({ error: 'Usa un número entero' })
    .min(min, { error: rangeMessage })
    .max(max, { error: rangeMessage })
}

export const pomodoroSettingsSchema = z.object({
  focusMinutes: boundedInteger('focusMinutes', 'minutos'),
  shortBreakMinutes: boundedInteger('shortBreakMinutes', 'minutos'),
  longBreakMinutes: boundedInteger('longBreakMinutes', 'minutos'),
  longBreakInterval: boundedInteger('longBreakInterval', 'bloques'),
})

export type PomodoroSettingsInput = z.input<typeof pomodoroSettingsSchema>
export type PomodoroSettingsData = z.output<typeof pomodoroSettingsSchema>
