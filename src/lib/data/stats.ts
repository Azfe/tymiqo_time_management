import 'server-only'
import type { Category } from '@/lib/data/categories'
import { reportUnexpectedError } from '@/lib/db-errors'
import { createClient } from '@/lib/supabase/server'
import {
  getDailyTotals,
  getLastNDays,
  getPeriodTotals,
  getStatsRangeStart,
  type DailyTotal,
  type PeriodTotals,
} from '@/lib/time/totals'

/** Days shown in the bar chart (RF-18): today and the 6 previous days. */
export const CHART_DAYS = 7

/** A saved session with only the columns the statistics need. */
export type StatsSession = {
  startedAt: string
  durationSeconds: number
  /** `null` when the session has no category ("Sin categoría"). */
  category: Category | null
}

export type StatsData = {
  /** Totals for today and this week (Monday to today), RF-17. */
  totals: PeriodTotals
  /** Seconds per day for the last `CHART_DAYS` days, oldest first, RF-18. */
  lastDays: DailyTotal[]
}

/**
 * The signed-in user's sessions started at or after `from` (RLS filters by
 * user), with their category. One query per page load: every statistic is
 * computed from its result with the pure functions in `src/lib/time/`.
 */
async function getStatsSessions(from: Date): Promise<StatsSession[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('sessions')
    .select('started_at, duration_seconds, categories(id, name, color)')
    .gte('started_at', from.toISOString())
    .order('started_at', { ascending: true })

  if (error) {
    reportUnexpectedError('getStatsData', error)
    throw new Error('No se han podido cargar tus estadísticas')
  }
  return data.map((row) => ({
    startedAt: row.started_at,
    durationSeconds: row.duration_seconds,
    category: row.categories,
  }))
}

/**
 * Statistics for the dashboard and the stats page. Days and weeks are
 * computed in `timeZone` with weeks starting on Monday; a session counts
 * for the day of its `started_at` (see `src/lib/time/totals.ts`).
 *
 * @param now Request time, created by the page after reading dynamic data.
 */
export async function getStatsData(
  now: Date,
  timeZone: string,
): Promise<StatsData> {
  const sessions = await getStatsSessions(
    getStatsRangeStart(now, timeZone, CHART_DAYS),
  )
  return {
    totals: getPeriodTotals(sessions, now, timeZone),
    lastDays: getDailyTotals(
      sessions,
      getLastNDays(now, timeZone, CHART_DAYS),
      timeZone,
    ),
  }
}
