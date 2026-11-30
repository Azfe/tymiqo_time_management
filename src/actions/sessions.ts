'use server'

import { revalidatePath } from 'next/cache'
import { fail, ok, type ActionResult } from '@/actions/result'
import {
  FALLBACK_ERROR_MESSAGE,
  getErrorCode,
  getErrorMessage,
  reportUnexpectedError,
} from '@/lib/db-errors'
import { createClient } from '@/lib/supabase/server'
import { getFieldErrors } from '@/lib/validation/field-errors'
import {
  saveSessionSchema,
  sessionIdSchema,
  type SaveSessionInput,
} from '@/lib/validation/sessions'

const INVALID_SESSION_MESSAGE = 'No hemos podido guardar esta sesión'
const MISSING_CATEGORY_MESSAGE = 'Esa categoría ya no existe'
const NOT_FOUND_MESSAGE = 'No hemos encontrado ese elemento'
const CATEGORY_GONE_CODES = new Set(['23503', '42501'])
const UNIQUE_VIOLATION_CODE = '23505'

const missingCategory = () =>
  fail(MISSING_CATEGORY_MESSAGE, { categoryId: MISSING_CATEGORY_MESSAGE })

const AFFECTED_PATHS = ['/dashboard', '/history', '/stats']

export type SavedSession = { id: string; durationSeconds: number }

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

/**
 * The id was already saved (another tab or a repeated retry): returns that
 * session if it is the user's own (RLS hides anyone else's).
 * `insertError` is the unique violation, reported if the row is not visible.
 */
async function getAlreadySavedSession(
  supabase: SupabaseClient,
  id: string,
  insertError: unknown,
): Promise<ActionResult<SavedSession>> {
  const { data, error } = await supabase
    .from('sessions')
    .select('id, duration_seconds')
    .eq('id', id)
    .maybeSingle()
  if (error) return fail(getErrorMessage(error, 'saveSession'))
  if (!data) {
    reportUnexpectedError('saveSession', insertError)
    return fail(FALLBACK_ERROR_MESSAGE)
  }
  return ok({ id: data.id, durationSeconds: data.duration_seconds })
}

export async function saveSession(
  input: SaveSessionInput,
): Promise<ActionResult<SavedSession>> {
  const parsed = saveSessionSchema.safeParse(input)
  if (!parsed.success) {
    return fail(INVALID_SESSION_MESSAGE, getFieldErrors(parsed.error))
  }

  const { id, startedAt, endedAt, durationSeconds, mode, categoryId, note } =
    parsed.data
  const supabase = await createClient()
  // user_id is set by the database (default auth.uid()), never by the client.
  const { data, error } = await supabase
    .from('sessions')
    .insert({
      // A client id makes the save idempotent; otherwise the default applies.
      ...(id ? { id } : {}),
      started_at: startedAt,
      ended_at: endedAt,
      duration_seconds: durationSeconds,
      mode,
      category_id: categoryId ?? null,
      note,
    })
    .select('id, duration_seconds')
    .single()

  if (error && id && getErrorCode(error) === UNIQUE_VIOLATION_CODE) {
    const saved = await getAlreadySavedSession(supabase, id, error)
    if (saved.ok) AFFECTED_PATHS.forEach((path) => revalidatePath(path))
    return saved
  }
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

export async function deleteSession(
  id: string,
): Promise<ActionResult<{ id: string }>> {
  const parsedId = sessionIdSchema.safeParse(id)
  if (!parsedId.success) return fail(NOT_FOUND_MESSAGE)

  const supabase = await createClient()
  // RLS hides other users' rows: deleting one affects 0 rows without an error.
  const { data, error } = await supabase
    .from('sessions')
    .delete()
    .eq('id', parsedId.data)
    .select('id')

  if (error) return fail(getErrorMessage(error, 'deleteSession'))
  if (data.length === 0) return fail(NOT_FOUND_MESSAGE)

  AFFECTED_PATHS.forEach((path) => revalidatePath(path))
  return ok({ id: data[0].id })
}
