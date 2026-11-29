import 'server-only'
import { cache } from 'react'
import { reportUnexpectedError } from '@/lib/db-errors'
import { createClient } from '@/lib/supabase/server'

export type CurrentUser = {
  id: string
  email: string
}

/**
 * Returns the signed-in user from the verified JWT (`getClaims()`), or `null`
 * when there is no valid session. Deduplicated per request with React `cache`
 * so several Server Components can call it without extra round trips.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()

  if (error) {
    reportUnexpectedError('getCurrentUser', error)
    return null
  }
  if (!data?.claims.sub) return null

  const { sub, email } = data.claims
  return { id: sub, email: typeof email === 'string' ? email : '' }
})
