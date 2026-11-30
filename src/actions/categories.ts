'use server'

import { revalidatePath } from 'next/cache'
import { fail, ok, type ActionResult } from '@/actions/result'
import { getErrorCode, getErrorMessage } from '@/lib/db-errors'
import type { Category } from '@/lib/data/categories'
import { createClient } from '@/lib/supabase/server'
import {
  categoryIdSchema,
  categorySchema,
  type CategoryInput,
} from '@/lib/validation/categories'
import { getFieldErrors } from '@/lib/validation/field-errors'

const NOT_FOUND_MESSAGE = 'No hemos encontrado ese elemento'
const INVALID_FORM_MESSAGE = 'Revisa los datos del formulario'
const UNIQUE_VIOLATION = '23505'

const AFFECTED_PATHS = ['/categories', '/dashboard', '/history', '/stats']

function revalidateCategoryPaths() {
  AFFECTED_PATHS.forEach((path) => revalidatePath(path))
}

/** A duplicate name is reported on the `name` field; other errors are general. */
function writeError(error: unknown, context: string): ActionResult<never> {
  const message = getErrorMessage(error, context)
  return getErrorCode(error) === UNIQUE_VIOLATION
    ? fail(message, { name: message })
    : fail(message)
}

export async function createCategory(
  input: CategoryInput,
): Promise<ActionResult<Category>> {
  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) {
    return fail(INVALID_FORM_MESSAGE, getFieldErrors(parsed.error))
  }

  const { name, color } = parsed.data
  const supabase = await createClient()
  // user_id is set by the database (default auth.uid()), never by the client.
  const { data, error } = await supabase
    .from('categories')
    .insert({ name, color })
    .select('id, name, color')
    .single()

  if (error) return writeError(error, 'createCategory')

  revalidateCategoryPaths()
  return ok(data)
}

export async function updateCategory(
  id: string,
  input: CategoryInput,
): Promise<ActionResult<{ id: string }>> {
  const parsedId = categoryIdSchema.safeParse(id)
  if (!parsedId.success) return fail(NOT_FOUND_MESSAGE)

  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) {
    return fail(INVALID_FORM_MESSAGE, getFieldErrors(parsed.error))
  }

  const { name, color } = parsed.data
  const supabase = await createClient()
  // RLS hides other users' rows: updating one affects 0 rows without an error.
  const { data, error } = await supabase
    .from('categories')
    .update({ name, color })
    .eq('id', parsedId.data)
    .select('id')

  if (error) return writeError(error, 'updateCategory')
  if (data.length === 0) return fail(NOT_FOUND_MESSAGE)

  revalidateCategoryPaths()
  return ok({ id: data[0].id })
}

/** Sessions of the category are kept with `category_id = null` (on delete set null). */
export async function deleteCategory(
  id: string,
): Promise<ActionResult<{ id: string }>> {
  const parsedId = categoryIdSchema.safeParse(id)
  if (!parsedId.success) return fail(NOT_FOUND_MESSAGE)

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('categories')
    .delete()
    .eq('id', parsedId.data)
    .select('id')

  if (error) return fail(getErrorMessage(error, 'deleteCategory'))
  if (data.length === 0) return fail(NOT_FOUND_MESSAGE)

  revalidateCategoryPaths()
  return ok({ id: data[0].id })
}
