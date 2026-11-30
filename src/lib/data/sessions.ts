import 'server-only'
import type { Category } from '@/lib/data/categories'
import { getErrorCode, reportUnexpectedError } from '@/lib/db-errors'
import { getPageCount, getPageRange, normalizePage } from '@/lib/pagination'
import { createClient } from '@/lib/supabase/server'
import { toSessionMode, type SessionMode } from '@/lib/validation/sessions'

export const HISTORY_PAGE_SIZE = 20

const SESSION_LIST_COLUMNS =
  'id, started_at, ended_at, duration_seconds, mode, note, categories(id, name, color)'

/** PostgREST error when the requested range starts after the last row. */
const RANGE_NOT_SATISFIABLE = 'PGRST103'

const LOAD_ERROR_MESSAGE = 'No se han podido cargar tus sesiones'

export type SessionListItem = {
  id: string
  startedAt: string
  endedAt: string
  durationSeconds: number
  mode: SessionMode
  note: string | null
  /** `null` when the session has no category ("Sin categoría"). */
  category: Category | null
}

/** History query with the optional filters of RF-15. */
export type SessionQuery = {
  page: number
  /** Only sessions started at or after this instant. */
  from?: Date | null
  /** Only sessions started before this instant (exclusive). */
  to?: Date | null
  /**
   * Only sessions of this category; `null` = only sessions without a
   * category ("Sin categoría"); `undefined` = any category.
   */
  categoryId?: string | null
}

export type SessionPage = {
  sessions: SessionListItem[]
  /** Sessions matching the query across all pages. */
  total: number
  page: number
  pageCount: number
}

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

type SessionFilters = Omit<SessionQuery, 'page'>

/** Applies the history filters to a sessions query (list or count). */
function applyFilters<
  Q extends {
    gte(column: 'started_at', value: string): Q
    lt(column: 'started_at', value: string): Q
    eq(column: 'category_id', value: string): Q
    is(column: 'category_id', value: null): Q
  },
>(query: Q, { from, to, categoryId }: SessionFilters): Q {
  let filtered = query
  if (from) filtered = filtered.gte('started_at', from.toISOString())
  if (to) filtered = filtered.lt('started_at', to.toISOString())
  if (categoryId) filtered = filtered.eq('category_id', categoryId)
  else if (categoryId === null) filtered = filtered.is('category_id', null)
  return filtered
}

async function countSessions(
  supabase: SupabaseClient,
  filters: SessionFilters,
): Promise<number> {
  const { count, error } = await applyFilters(
    supabase.from('sessions').select('id', { count: 'exact', head: true }),
    filters,
  )
  if (error) {
    reportUnexpectedError('getSessions', error)
    throw new Error(LOAD_ERROR_MESSAGE)
  }
  return count ?? 0
}

/**
 * One page of the signed-in user's sessions matching the filters, newest
 * first, with their category (RLS filters by user). A page past the last
 * one returns no sessions but the real total, so the page can link back.
 */
export async function getSessions({
  page: requestedPage,
  ...filters
}: SessionQuery): Promise<SessionPage> {
  const page = normalizePage(requestedPage)
  const { from, to } = getPageRange(page, HISTORY_PAGE_SIZE)
  const supabase = await createClient()
  const { data, error, count } = await applyFilters(
    supabase.from('sessions').select(SESSION_LIST_COLUMNS, { count: 'exact' }),
    filters,
  )
    .order('started_at', { ascending: false })
    // Tie-breaker so pages never repeat or skip rows.
    .order('id', { ascending: false })
    .range(from, to)

  if (error && getErrorCode(error) === RANGE_NOT_SATISFIABLE) {
    const total = await countSessions(supabase, filters)
    return {
      sessions: [],
      total,
      page,
      pageCount: getPageCount(total, HISTORY_PAGE_SIZE),
    }
  }
  if (error) {
    reportUnexpectedError('getSessions', error)
    throw new Error(LOAD_ERROR_MESSAGE)
  }

  const total = count ?? data.length
  return {
    sessions: data.map((row) => ({
      id: row.id,
      startedAt: row.started_at,
      endedAt: row.ended_at,
      durationSeconds: row.duration_seconds,
      mode: toSessionMode(row.mode),
      note: row.note,
      category: row.categories,
    })),
    total,
    page,
    pageCount: getPageCount(total, HISTORY_PAGE_SIZE),
  }
}
