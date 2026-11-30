import { getDayKey } from '@/lib/time/days'

/**
 * Time split by category (RF-19). A session counts for the calendar day of
 * its `started_at` in the user's time zone, as in `src/lib/time/totals.ts`.
 */

/** Minimal category shape the split needs. */
export type SplitCategory = {
  id: string
  name: string
}

export type SplitSession<C extends SplitCategory> = {
  startedAt: string
  durationSeconds: number
  /** `null` for sessions without a category (also after it was deleted). */
  category: C | null
}

export type CategoryShare<C extends SplitCategory> = {
  /** `null` groups every session without a category. */
  category: C | null
  seconds: number
  /** Whole percentage of the total; all shares add up to exactly 100. */
  percent: number
}

/** Inclusive range of calendar days, `yyyy-MM-dd`. */
export type DayRange = {
  from: string
  to: string
}

const PERCENT_TOTAL = 100

function compareShares<C extends SplitCategory>(
  a: CategoryShare<C>,
  b: CategoryShare<C>,
): number {
  if (a.seconds !== b.seconds) return b.seconds - a.seconds
  // Ties by name; the group without a category goes last.
  if (a.category === null) return b.category === null ? 0 : 1
  if (b.category === null) return -1
  return a.category.name.localeCompare(b.category.name, 'es')
}

/**
 * Whole percentages that add up to exactly 100 (largest remainder method):
 * every share gets its rounded-down percentage, and the points left over go
 * to the shares with the largest remainders (ties keep the input order).
 */
function toWholePercents(seconds: readonly number[], total: number): number[] {
  const exact = seconds.map((value) => (value * PERCENT_TOTAL) / total)
  const percents = exact.map(Math.floor)
  const leftover =
    PERCENT_TOTAL - percents.reduce((sum, percent) => sum + percent, 0)
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - percents[index] }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index)
  for (const { index } of byRemainder.slice(0, leftover)) {
    percents[index] += 1
  }
  return percents
}

/**
 * Active seconds and percentage per category for the sessions whose day (in
 * `timeZone`) falls inside `range`, sorted by time (most first, ties by
 * name, "no category" last). Returns an empty list when there is no time.
 */
export function getCategorySplit<C extends SplitCategory>(
  sessions: readonly SplitSession<C>[],
  range: DayRange,
  timeZone: string,
): CategoryShare<C>[] {
  const groups = new Map<string | null, CategoryShare<C>>()
  for (const session of sessions) {
    const day = getDayKey(session.startedAt, timeZone)
    if (day < range.from || day > range.to) continue
    if (session.durationSeconds <= 0) continue

    const key = session.category?.id ?? null
    const group = groups.get(key)
    if (group) group.seconds += session.durationSeconds
    else
      groups.set(key, {
        category: session.category,
        seconds: session.durationSeconds,
        percent: 0,
      })
  }

  const shares = Array.from(groups.values()).sort(compareShares)
  const total = shares.reduce((sum, share) => sum + share.seconds, 0)
  if (total === 0) return []

  const percents = toWholePercents(
    shares.map((share) => share.seconds),
    total,
  )
  return shares.map((share, index) => ({ ...share, percent: percents[index] }))
}
