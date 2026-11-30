'use server'

import { revalidatePath } from 'next/cache'
import { fail, ok, type ActionResult } from '@/actions/result'
import { getErrorMessage } from '@/lib/db-errors'
import { createClient } from '@/lib/supabase/server'
import { getFieldErrors } from '@/lib/validation/field-errors'
import {
  saveSessionSchema,
  type SaveSessionInput,
} from '@/lib/validation/sessions'

const INVALID_SESSION_MESSAGE = 'No hemos podido guardar esta sesión'

const AFFECTED_PATHS = ['/dashboard', '/history', '/stats']

export type SavedSession = { id: string; durationSeconds: number }

export async function saveSession(
  input: SaveSessionInput,
): Promise<ActionResult<SavedSession>> {
  const parsed = saveSessionSchema.safeParse(input)
  if (!parsed.success) {
    return fail(INVALID_SESSION_MESSAGE, getFieldErrors(parsed.error))
  }

  const { startedAt, endedAt, durationSeconds, mode, categoryId } = parsed.data
  const supabase = await createClient()
  // user_id is set by the database (default auth.uid()), never by the client.
  const { data, error } = await supabase
    .from('sessions')
    .insert({
      started_at: startedAt,
      ended_at: endedAt,
      duration_seconds: durationSeconds,
      mode,
      category_id: categoryId ?? null,
    })
    .select('id, duration_seconds')
    .single()

  if (error) return fail(getErrorMessage(error, 'saveSession'))

  AFFECTED_PATHS.forEach((path) => revalidatePath(path))
  return ok({ id: data.id, durationSeconds: data.duration_seconds })
}
