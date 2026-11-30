import 'server-only'
import type { Category } from '@/lib/data/categories'
import { reportUnexpectedError } from '@/lib/db-errors'
import { createClient } from '@/lib/supabase/server'
import { getCategorySplit, type CategoryShare } from '@/lib/time/category-split'
import { getDayKey } from '@/lib/time/days'
import { getStreak, type Streak } from '@/lib/time/streak'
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

/** Days of the split by category (RF-19): today and the 29 previous days. */
export const SPLIT_DAYS = 30

/** Days the streak looks back (RF-20), today included; longer shows "365+". */
export const STREAK_DAYS = 365

/**
 * Most rows one statistics query returns. It matches the default `max-rows`
 * of the Supabase Data API, which would otherwise cut the result silently.
 * Sessions come newest first, so a cut only drops the oldest days.
 */
const MAX_STATS_ROWS = 1000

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
  /** Time per category in the last `SPLIT_DAYS` days, most first, RF-19. */
  categorySplit: CategoryShare<Category>[]
  /** Streak of days meeting the daily goal; `null` without a goal, RF-20. */
  streak: Streak | null
}

type StatsSessions = {
  /** Newest first. */
  sessions: StatsSession[]
  /** `false` when the row limit was reached and older sessions were left out. */
  complete: boolean
}

/**
 * The signed-in user's sessions started at or after `from` (RLS filters by
 * user), with their category, newest first. One query per page load: every
 * statistic is computed from its result with the pure functions in
 * `src/lib/time/`.
 */
async function getStatsSessions(from: Date): Promise<StatsSessions> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('sessions')
    .select('started_at, duration_seconds, categories(id, name, color)')
    .gte('started_at', from.toISOString())
    .order('started_at', { ascending: false })
    .limit(MAX_STATS_ROWS)

  if (error) {
    reportUnexpectedError('getStatsData', error)
    throw new Error('No se han podido cargar tus estadísticas')
  }
  return {
    sessions: data.map((row) => ({
      startedAt: row.started_at,
      durationSeconds: row.duration_seconds,
      category: row.categories,
    })),
    complete: data.length < MAX_STATS_ROWS,
  }
}

/**
 * Totals for today and this week only (RF-17), for the dashboard. Reads just
 * this week's sessions.
 *
 * @param now Request time, created by the page after reading dynamic data.
 */
export async function getPeriodTotalsData(
  now: Date,
  timeZone: string,
): Promise<PeriodTotals> {
  const { sessions } = await getStatsSessions(
    getStatsRangeStart(now, timeZone, 1),
  )
  return getPeriodTotals(sessions, now, timeZone)
}

/**
 * Statistics for the stats page. Days and weeks are computed in `timeZone`
 * with weeks starting on Monday; a session counts for the day of its
 * `started_at` (see `src/lib/time/totals.ts`). One query covers the longest
 * window needed: the streak lookback (`STREAK_DAYS`), which also contains
 * this week, the chart and the split.
 *
 * @param now Request time, created by the page after reading dynamic data.
 * @param dailyGoalMinutes The user's daily goal, `null` when not set.
 */
export async function getStatsData(
  now: Date,
  timeZone: string,
  dailyGoalMinutes: number | null,
): Promise<StatsData> {
  const { sessions, complete } = await getStatsSessions(
    getStatsRangeStart(now, timeZone, STREAK_DAYS),
  )
  const today = getDayKey(now, timeZone)
  const splitDays = getLastNDays(now, timeZone, SPLIT_DAYS)

  // If the row limit cut the result, the oldest day returned may be partial:
  // the streak only uses the days after it, and shows "n+" if it reaches them.
  const oldest = sessions.at(-1)
  const partialDay =
    complete || !oldest ? null : getDayKey(oldest.startedAt, timeZone)
  const streakDays = getLastNDays(now, timeZone, STREAK_DAYS).filter(
    (day) => partialDay === null || day > partialDay,
  )

  return {
    totals: getPeriodTotals(sessions, now, timeZone),
    lastDays: getDailyTotals(
      sessions,
      getLastNDays(now, timeZone, CHART_DAYS),
      timeZone,
    ),
    categorySplit: getCategorySplit(
      sessions,
      { from: splitDays[0] ?? today, to: today },
      timeZone,
    ),
    streak: getStreak(
      getDailyTotals(sessions, streakDays, timeZone),
      dailyGoalMinutes === null ? null : dailyGoalMinutes * 60,
      today,
    ),
  }
}
