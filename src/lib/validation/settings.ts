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

/** Largest goals in hours: a whole day and a whole week. */
export const GOAL_LIMITS = {
  dailyGoalHours: 24,
  weeklyGoalHours: 168,
} as const

export type GoalField = keyof typeof GOAL_LIMITS

const NUMBER_MESSAGE = 'Escribe un número'

/** Goals are set in steps of half an hour (stored as multiples of 30 min). */
export const GOAL_STEP_HOURS = 0.5

/**
 * Reads a goal as hours: an empty value means "no goal" (`null`); text is
 * parsed as a number, accepting a decimal comma ("1,5").
 */
function toGoalHours(value: string | number | null | undefined) {
  if (value === undefined || value === null) return null
  if (typeof value === 'number') return value
  const text = value.trim()
  return text === '' ? null : Number(text.replace(',', '.'))
}

/** Optional goal in hours: positive, in half-hour steps, up to `max`. */
function goalHours(field: GoalField) {
  const max = GOAL_LIMITS[field]
  return z
    .union([z.string(), z.number(), z.null()], { error: NUMBER_MESSAGE })
    .optional()
    .transform(toGoalHours)
    .pipe(
      z
        .number({ error: NUMBER_MESSAGE })
        .positive({ error: 'Debe ser mayor que 0' })
        .max(max, { error: `Máximo ${max} horas` })
        .multipleOf(GOAL_STEP_HOURS, { error: 'Usa tramos de media hora' })
        .nullable(),
    )
}

export const goalsSchema = z.object({
  dailyGoalHours: goalHours('dailyGoalHours'),
  weeklyGoalHours: goalHours('weeklyGoalHours'),
})

export type GoalsInput = z.input<typeof goalsSchema>
export type GoalsData = z.output<typeof goalsSchema>

/** Hours of a goal as stored in the database (minutes); `null` = no goal. */
export function goalHoursToMinutes(hours: number | null): number | null {
  return hours === null ? null : Math.round(hours * 60)
}

/** Minutes of a stored goal as hours for display; `null` = no goal. */
export function goalMinutesToHours(minutes: number | null): number | null {
  return minutes === null ? null : minutes / 60
}
