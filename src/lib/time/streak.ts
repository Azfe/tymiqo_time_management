import { addDaysToKey } from '@/lib/time/days'
import type { DailyTotal } from '@/lib/time/totals'

/** Streak of days meeting the daily goal (RF-20). */
export type Streak = {
  /** Consecutive days with the goal met, ending today or yesterday. */
  days: number
  /** Whether today's total already meets the goal (and counts in `days`). */
  todayMet: boolean
  /**
   * The streak reaches the oldest day of the data, so the real streak may be
   * longer (shown as "365+ días").
   */
  reachesWindowStart: boolean
}

/**
 * Consecutive days, ending today, whose total is at least `goalSeconds`.
 * Today not met yet does not break the streak: it then counts up to
 * yesterday. `dailyTotals` are the totals of consecutive days in the user's
 * time zone (e.g. from `getDailyTotals`); days outside them are unknown.
 * Returns `null` when there is no daily goal.
 */
export function getStreak(
  dailyTotals: readonly DailyTotal[],
  goalSeconds: number | null,
  todayKey: string,
): Streak | null {
  if (goalSeconds === null || goalSeconds <= 0) return null

  const totals = new Map(dailyTotals.map(({ day, seconds }) => [day, seconds]))
  const todayMet = (totals.get(todayKey) ?? 0) >= goalSeconds

  let days = 0
  let day = todayMet ? todayKey : addDaysToKey(todayKey, -1)
  let reachedStart = false
  for (;;) {
    const seconds = totals.get(day)
    if (seconds === undefined) {
      reachedStart = true
      break
    }
    if (seconds < goalSeconds) break
    days += 1
    day = addDaysToKey(day, -1)
  }

  return { days, todayMet, reachesWindowStart: reachedStart && days > 0 }
}
