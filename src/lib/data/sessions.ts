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

/** History query. The date range and category filters (RF-15) go here too. */
export type SessionQuery = {
  page: number
}

export type SessionPage = {
  sessions: SessionListItem[]
  /** Sessions matching the query across all pages. */
  total: number
  page: number
  pageCount: number
}

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

async function countSessions(supabase: SupabaseClient): Promise<number> {
  const { count, error } = await supabase
    .from('sessions')
    .select('id', { count: 'exact', head: true })
  if (error) {
    reportUnexpectedError('getSessions', error)
    throw new Error(LOAD_ERROR_MESSAGE)
  }
  return count ?? 0
}

/**
 * One page of the signed-in user's sessions, newest first, with their
 * category (RLS filters by user). A page past the last one returns no
 * sessions but the real total, so the page can link back.
 */
export async function getSessions(query: SessionQuery): Promise<SessionPage> {
  const page = normalizePage(query.page)
  const { from, to } = getPageRange(page, HISTORY_PAGE_SIZE)
  const supabase = await createClient()
  const { data, error, count } = await supabase
    .from('sessions')
    .select(SESSION_LIST_COLUMNS, { count: 'exact' })
    .order('started_at', { ascending: false })
    // Tie-breaker so pages never repeat or skip rows.
    .order('id', { ascending: false })
    .range(from, to)

  if (error && getErrorCode(error) === RANGE_NOT_SATISFIABLE) {
    const total = await countSessions(supabase)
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
