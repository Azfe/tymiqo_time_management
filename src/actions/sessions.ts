'use server'

import { revalidatePath } from 'next/cache'
import { fail, ok, type ActionResult } from '@/actions/result'
import { getErrorCode, getErrorMessage } from '@/lib/db-errors'
import { createClient } from '@/lib/supabase/server'
import { getFieldErrors } from '@/lib/validation/field-errors'
import {
  saveSessionSchema,
  type SaveSessionInput,
} from '@/lib/validation/sessions'

const INVALID_SESSION_MESSAGE = 'No hemos podido guardar esta sesión'
const MISSING_CATEGORY_MESSAGE = 'Esa categoría ya no existe'
const CATEGORY_GONE_CODES = new Set(['23503', '42501'])

const missingCategory = () =>
  fail(MISSING_CATEGORY_MESSAGE, { categoryId: MISSING_CATEGORY_MESSAGE })

const AFFECTED_PATHS = ['/dashboard', '/history', '/stats']

export type SavedSession = { id: string; durationSeconds: number }

export async function saveSession(
  input: SaveSessionInput,
): Promise<ActionResult<SavedSession>> {
  const parsed = saveSessionSchema.safeParse(input)
  if (!parsed.success) {
    return fail(INVALID_SESSION_MESSAGE, getFieldErrors(parsed.error))
  }

  const { startedAt, endedAt, durationSeconds, mode, categoryId, note } =
    parsed.data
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
      note,
    })
    .select('id, duration_seconds')
    .single()

  if (error) {
    // The category was deleted (e.g. in another tab): the RLS `with check`
    // (42501) or the foreign key (23503) rejects the row. The client then
    // offers to save the session without it.
    if (categoryId && CATEGORY_GONE_CODES.has(getErrorCode(error) ?? '')) {
      return missingCategory()
    }
    return fail(getErrorMessage(error, 'saveSession'))
  }

  AFFECTED_PATHS.forEach((path) => revalidatePath(path))
  return ok({ id: data.id, durationSeconds: data.duration_seconds })
}
