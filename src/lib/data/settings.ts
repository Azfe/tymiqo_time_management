import 'server-only'
import { cache } from 'react'
import { reportUnexpectedError } from '@/lib/db-errors'
import { createClient } from '@/lib/supabase/server'
import {
  DEFAULT_TIMEZONE,
  POMODORO_DEFAULTS,
  type PomodoroSettingsData,
} from '@/lib/validation/settings'

export type PomodoroSettings = PomodoroSettingsData

export type UserSettings = {
  pomodoro: PomodoroSettings
  dailyGoalMinutes: number | null
  weeklyGoalMinutes: number | null
  timezone: string
}

/** Daily and weekly goals in minutes; `null` means no goal. */
export type Goals = Pick<UserSettings, 'dailyGoalMinutes' | 'weeklyGoalMinutes'>

export const DEFAULT_SETTINGS: UserSettings = {
  pomodoro: { ...POMODORO_DEFAULTS },
  dailyGoalMinutes: null,
  weeklyGoalMinutes: null,
  timezone: DEFAULT_TIMEZONE,
}

/**
 * The signed-in user's settings (RLS filters by user). The row is created at
 * sign-up by the `handle_new_user` trigger; if it is missing, the defaults
 * are returned. Deduplicated per request with React `cache`.
 */
export const getSettings = cache(async (): Promise<UserSettings> => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('user_settings')
    .select(
      'pomodoro_focus_minutes, pomodoro_short_break_minutes, pomodoro_long_break_minutes, pomodoro_long_break_interval, daily_goal_minutes, weekly_goal_minutes, timezone',
    )
    .maybeSingle()

  if (error) {
    reportUnexpectedError('getSettings', error)
    throw new Error('No se han podido cargar tus ajustes')
  }
  if (!data) return DEFAULT_SETTINGS

  return {
    pomodoro: {
      focusMinutes: data.pomodoro_focus_minutes,
      shortBreakMinutes: data.pomodoro_short_break_minutes,
      longBreakMinutes: data.pomodoro_long_break_minutes,
      longBreakInterval: data.pomodoro_long_break_interval,
    },
    dailyGoalMinutes: data.daily_goal_minutes,
    weeklyGoalMinutes: data.weekly_goal_minutes,
    timezone: data.timezone,
  }
})
