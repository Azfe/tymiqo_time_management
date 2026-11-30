import { addDays, format } from 'date-fns'
import { getDayKey, parseDayKey } from '@/lib/time/days'

/**
 * Time totals for the statistics (RF-17, RF-18).
 *
 * Counting rule: a session counts entirely for the calendar day of its
 * `started_at` in the user's time zone, and for the week (Monday to Sunday)
 * that contains that day. Sessions are never split across midnight, so a
 * session from 23:50 to 00:20 adds all its time to the day it started. This
 * is the same rule the history uses to group sessions (`groupByDay`).
 * Durations are the stored active time (`duration_seconds`), pauses excluded.
 */

/** Minimal session shape the totals need. */
export type TimedSession = {
  startedAt: string
  durationSeconds: number
}

export type DailyTotal = {
  /** Calendar day in the user's time zone, `yyyy-MM-dd`. */
  day: string
  seconds: number
}

export type PeriodTotals = {
  todaySeconds: number
  weekSeconds: number
}

const DAY_KEY_FORMAT = 'yyyy-MM-dd'

/**
 * Moves a calendar day by `amount` days. Computed in UTC, where every day
 * lasts 24 h, so DST changes in the user's zone cannot shift the result.
 */
function addDaysToKey(dayKey: string, amount: number): string {
  return format(addDays(parseDayKey(dayKey, 'UTC'), amount), DAY_KEY_FORMAT)
}

/** Monday (`yyyy-MM-dd`) of the week that contains `now` in `timeZone`. */
export function getWeekStartKey(now: Date, timeZone: string): string {
  const today = getDayKey(now, timeZone)
  // getDay(): 0 = Sunday … 6 = Saturday; days since Monday = (day + 6) % 7.
  const daysSinceMonday = (parseDayKey(today, 'UTC').getDay() + 6) % 7
  return addDaysToKey(today, -daysSinceMonday)
}

/** First instant of the week (Monday 00:00) that contains `now` in `timeZone`. */
export function startOfWeek(now: Date, timeZone: string): Date {
  return new Date(
    parseDayKey(getWeekStartKey(now, timeZone), timeZone).getTime(),
  )
}

/**
 * The last `count` calendar days in `timeZone`, today included, oldest
 * first (e.g. 7 → today and the 6 previous days).
 */
export function getLastNDays(
  now: Date,
  timeZone: string,
  count: number,
): string[] {
  const today = getDayKey(now, timeZone)
  return Array.from({ length: Math.max(0, count) }, (_, index) =>
    addDaysToKey(today, index - count + 1),
  )
}

/**
 * First instant needed to compute both this week's total and the last
 * `days` days: the start of whichever begins earlier, in `timeZone`.
 */
export function getStatsRangeStart(
  now: Date,
  timeZone: string,
  days: number,
): Date {
  const weekStart = getWeekStartKey(now, timeZone)
  const [windowStart = weekStart] = getLastNDays(now, timeZone, days)
  const earliest = windowStart < weekStart ? windowStart : weekStart
  return new Date(parseDayKey(earliest, timeZone).getTime())
}

/**
 * Active seconds per day for the given days, in the same order and filled
 * with zeros. Sessions on other days are ignored. See the counting rule at
 * the top of this file.
 */
export function getDailyTotals(
  sessions: readonly TimedSession[],
  dayKeys: readonly string[],
  timeZone: string,
): DailyTotal[] {
  const totals = new Map(dayKeys.map((day) => [day, 0]))
  for (const session of sessions) {
    const day = getDayKey(session.startedAt, timeZone)
    const current = totals.get(day)
    if (current !== undefined) {
      totals.set(day, current + session.durationSeconds)
    }
  }
  return dayKeys.map((day) => ({ day, seconds: totals.get(day) ?? 0 }))
}

/**
 * Active seconds today and this week (Monday to today) in `timeZone`.
 * Sessions after today are ignored. See the counting rule at the top of
 * this file.
 */
export function getPeriodTotals(
  sessions: readonly TimedSession[],
  now: Date,
  timeZone: string,
): PeriodTotals {
  const today = getDayKey(now, timeZone)
  const weekStart = getWeekStartKey(now, timeZone)
  let todaySeconds = 0
  let weekSeconds = 0
  for (const session of sessions) {
    const day = getDayKey(session.startedAt, timeZone)
    if (day < weekStart || day > today) continue
    weekSeconds += session.durationSeconds
    if (day === today) todaySeconds += session.durationSeconds
  }
  return { todaySeconds, weekSeconds }
}
