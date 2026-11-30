import { TZDate } from '@date-fns/tz'
import { addDays, format, subDays } from 'date-fns'
import { es } from 'date-fns/locale'

const DAY_KEY_FORMAT = 'yyyy-MM-dd'
const DAY_FORMAT = "EEEE, d 'de' MMMM"
const DAY_WITH_YEAR_FORMAT = "EEEE, d 'de' MMMM 'de' yyyy"

type Instant = string | Date

function inTimeZone(instant: Instant, timeZone: string): TZDate {
  const time =
    typeof instant === 'string' ? Date.parse(instant) : instant.getTime()
  return new TZDate(time, timeZone)
}

/** Start (midnight) of a calendar day `yyyy-MM-dd` in the given time zone. */
export function parseDayKey(dayKey: string, timeZone: string): TZDate {
  const [year, month, day] = dayKey.split('-').map(Number)
  return new TZDate(year, month - 1, day, timeZone)
}

/**
 * Moves a calendar day `yyyy-MM-dd` by `amount` days. Computed in UTC, where
 * every day lasts 24 h, so DST changes in the user's zone cannot shift it.
 */
export function addDaysToKey(dayKey: string, amount: number): string {
  return format(addDays(parseDayKey(dayKey, 'UTC'), amount), DAY_KEY_FORMAT)
}

/** Calendar day (`yyyy-MM-dd`) of an instant in the given time zone. */
export function getDayKey(instant: Instant, timeZone: string): string {
  return format(inTimeZone(instant, timeZone), DAY_KEY_FORMAT)
}

/** Time of day (`HH:mm`, 24 h) of an instant in the given time zone. */
export function formatTimeOfDay(instant: Instant, timeZone: string): string {
  return format(inTimeZone(instant, timeZone), 'HH:mm')
}

export type DayGroup<T> = {
  /** Calendar day in the user's time zone, `yyyy-MM-dd`. */
  day: string
  items: T[]
}

/**
 * Groups items by the calendar day of `startedAt` in `timeZone`. Groups keep
 * the order in which their first item appears, and items keep their order
 * inside each group (sessions arrive newest first).
 */
export function groupByDay<T extends { startedAt: string }>(
  items: readonly T[],
  timeZone: string,
): DayGroup<T>[] {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const day = getDayKey(item.startedAt, timeZone)
    const group = groups.get(day)
    if (group) group.push(item)
    else groups.set(day, [item])
  }
  return Array.from(groups, ([day, groupItems]) => ({
    day,
    items: groupItems,
  }))
}

/**
 * Lower-case Spanish name of a day relative to `now`: "hoy", "ayer", or
 * e.g. "lunes, 24 de noviembre" (with the year when it is not the current one).
 */
export function formatDayLabel(
  dayKey: string,
  now: Date,
  timeZone: string,
): string {
  const today = inTimeZone(now, timeZone)
  if (dayKey === format(today, DAY_KEY_FORMAT)) return 'hoy'
  if (dayKey === format(subDays(today, 1), DAY_KEY_FORMAT)) return 'ayer'

  const day = parseDayKey(dayKey, timeZone)
  const pattern =
    day.getFullYear() === today.getFullYear()
      ? DAY_FORMAT
      : DAY_WITH_YEAR_FORMAT
  return format(day, pattern, { locale: es })
}

/** Day label for a heading, e.g. "Hoy" or "Lunes, 24 de noviembre". */
export function formatDayHeading(
  dayKey: string,
  now: Date,
  timeZone: string,
): string {
  const label = formatDayLabel(dayKey, now, timeZone)
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/**
 * Day label for the middle of a sentence: "de hoy", "de ayer" or
 * "del lunes, 24 de noviembre" (as in "Borrar sesión del lunes…").
 */
export function formatDayPhrase(
  dayKey: string,
  now: Date,
  timeZone: string,
): string {
  const label = formatDayLabel(dayKey, now, timeZone)
  return label === 'hoy' || label === 'ayer' ? `de ${label}` : `del ${label}`
}

/**
 * Short label of a day for a chart axis: "Hoy" for today (`now` in
 * `timeZone`), otherwise the abbreviated Spanish weekday ("lun", "mié").
 */
export function formatWeekdayShort(
  dayKey: string,
  now: Date,
  timeZone: string,
): string {
  if (dayKey === getDayKey(now, timeZone)) return 'Hoy'
  return format(parseDayKey(dayKey, timeZone), 'EEE', { locale: es })
}

/**
 * Label of a day for a list next to a chart: "Hoy" or e.g. "Lunes 24"
 * (weekday and day of the month).
 */
export function formatWeekdayLong(
  dayKey: string,
  now: Date,
  timeZone: string,
): string {
  if (dayKey === getDayKey(now, timeZone)) return 'Hoy'
  const label = format(parseDayKey(dayKey, timeZone), 'EEEE d', { locale: es })
  return label.charAt(0).toUpperCase() + label.slice(1)
}
