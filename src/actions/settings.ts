'use server'

import { revalidatePath } from 'next/cache'
import { fail, ok, type ActionResult } from '@/actions/result'
import { getCurrentUser } from '@/lib/data/auth'
import type { PomodoroSettings } from '@/lib/data/settings'
import { getErrorMessage } from '@/lib/db-errors'
import { createClient } from '@/lib/supabase/server'
import { getFieldErrors } from '@/lib/validation/field-errors'
import {
  pomodoroSettingsSchema,
  type PomodoroSettingsInput,
} from '@/lib/validation/settings'

const NOT_FOUND_MESSAGE = 'No hemos encontrado ese elemento'
const INVALID_FORM_MESSAGE = 'Revisa los datos del formulario'

const AFFECTED_PATHS = ['/settings', '/dashboard', '/stats']

export async function updatePomodoroSettings(
  input: PomodoroSettingsInput,
): Promise<ActionResult<PomodoroSettings>> {
  const parsed = pomodoroSettingsSchema.safeParse(input)
  if (!parsed.success) {
    return fail(INVALID_FORM_MESSAGE, getFieldErrors(parsed.error))
  }

  const user = await getCurrentUser()
  if (!user) return fail(NOT_FOUND_MESSAGE)

  const {
    focusMinutes,
    shortBreakMinutes,
    longBreakMinutes,
    longBreakInterval,
  } = parsed.data
  const supabase = await createClient()
  // The user id comes from the verified JWT, never from the client; RLS also
  // limits the update to the user's own row. `updated_at` is set by a trigger.
  const { data, error } = await supabase
    .from('user_settings')
    .update({
      pomodoro_focus_minutes: focusMinutes,
      pomodoro_short_break_minutes: shortBreakMinutes,
      pomodoro_long_break_minutes: longBreakMinutes,
      pomodoro_long_break_interval: longBreakInterval,
    })
    .eq('user_id', user.id)
    .select(
      'pomodoro_focus_minutes, pomodoro_short_break_minutes, pomodoro_long_break_minutes, pomodoro_long_break_interval',
    )

  if (error) return fail(getErrorMessage(error, 'updatePomodoroSettings'))
  if (data.length === 0) return fail(NOT_FOUND_MESSAGE)

  AFFECTED_PATHS.forEach((path) => revalidatePath(path))
  const [row] = data
  return ok({
    focusMinutes: row.pomodoro_focus_minutes,
    shortBreakMinutes: row.pomodoro_short_break_minutes,
    longBreakMinutes: row.pomodoro_long_break_minutes,
    longBreakInterval: row.pomodoro_long_break_interval,
  })
}
