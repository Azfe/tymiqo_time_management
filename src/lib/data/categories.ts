import 'server-only'
import { reportUnexpectedError } from '@/lib/db-errors'
import { createClient } from '@/lib/supabase/server'
import type { Tables } from '@/types/database'

export type Category = Pick<Tables<'categories'>, 'id' | 'name' | 'color'>

/** The signed-in user's categories ordered by name (RLS filters by user). */
export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, color')
    .order('name')

  if (error) {
    reportUnexpectedError('getCategories', error)
    throw new Error('No se han podido cargar las categorías')
  }
  return data
}
