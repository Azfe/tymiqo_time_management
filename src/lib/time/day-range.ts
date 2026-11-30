import { TZDate } from '@date-fns/tz'
import { addDays, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { parseDayKey } from '@/lib/time/days'

export type InstantRange = {
  /** First instant of the `from` day, inclusive; `null` = no lower bound. */
  start: Date | null
  /** First instant of the day after `to`, exclusive; `null` = no upper bound. */
  end: Date | null
}

function toPlainDate(date: TZDate): Date {
  return new Date(date.getTime())
}

/**
 * Calendar day after `dayKey`. Computed in UTC, where every day lasts 24 h:
 * adding a day to a shifted local midnight (e.g. 01:00 when midnight does not
 * exist) would keep the shift.
 */
function getNextDayKey(dayKey: string): string {
  return format(addDays(parseDayKey(dayKey, 'UTC'), 1), 'yyyy-MM-dd')
}

/**
 * Converts an inclusive range of calendar days (`yyyy-MM-dd`) in `timeZone`
 * into the half-open range of instants `[start, end)` to filter
 * `started_at`. Days are found in the time zone itself, so days of 23 or
 * 25 hours (DST changes) are covered exactly.
 */
export function getDayRangeInstants(
  from: string | null,
  to: string | null,
  timeZone: string,
): InstantRange {
  return {
    start: from ? toPlainDate(parseDayKey(from, timeZone)) : null,
    end: to ? toPlainDate(parseDayKey(getNextDayKey(to), timeZone)) : null,
  }
}

const DAY_MONTH = "d 'de' MMMM"
const DAY_MONTH_YEAR = "d 'de' MMMM 'de' yyyy"

/**
 * Spanish phrase for a range of calendar days, for the history filter
 * summary: "del 1 al 15 de noviembre", "del 28 de octubre al 3 de
 * noviembre", "del 5 de noviembre", "desde el 1 de noviembre", "hasta el 15
 * de noviembre". The year is added when a day is not in the current year
 * (`now` in `timeZone`). Returns `null` when there is no range.
 */
export function formatDayRangePhrase(
  from: string | null,
  to: string | null,
  now: Date,
  timeZone: string,
): string | null {
  const currentYear = new TZDate(now.getTime(), timeZone).getFullYear()
  const start = from ? parseDayKey(from, timeZone) : null
  const end = to ? parseDayKey(to, timeZone) : null

  function formatDay(day: TZDate, withYear: boolean): string {
    return format(day, withYear ? DAY_MONTH_YEAR : DAY_MONTH, { locale: es })
  }

  if (start && end) {
    const sameYear = start.getFullYear() === end.getFullYear()
    const showYear = !sameYear || end.getFullYear() !== currentYear
    const endText = formatDay(end, showYear)
    if (from === to) return `del ${endText}`
    if (sameYear && start.getMonth() === end.getMonth()) {
      return `del ${start.getDate()} al ${endText}`
    }
    return `del ${formatDay(start, !sameYear)} al ${endText}`
  }
  if (start) {
    return `desde el ${formatDay(start, start.getFullYear() !== currentYear)}`
  }
  if (end) {
    return `hasta el ${formatDay(end, end.getFullYear() !== currentYear)}`
  }
  return null
}
