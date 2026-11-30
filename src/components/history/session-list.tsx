import { DeleteSessionDialog } from '@/components/history/delete-session-dialog'
import { SESSION_LIST_SUMMARY_ID } from '@/components/history/session-list-summary-id'
import { NO_CATEGORY_LABEL } from '@/lib/categories'
import type { SessionListItem } from '@/lib/data/sessions'
import { getHistoryHref } from '@/lib/pagination'
import {
  formatDayHeading,
  formatDayPhrase,
  formatTimeOfDay,
  groupByDay,
} from '@/lib/time/days'
import { formatDuration } from '@/lib/time/format'
import type { HistoryFilters } from '@/lib/validation/history'
import { SESSION_MODE_LABELS } from '@/lib/validation/sessions'

type SessionListProps = {
  sessions: SessionListItem[]
  total: number
  page: number
  /** Reference instant for "Hoy" / "Ayer", computed on the server. */
  now: Date
  timeZone: string
  /** Active filters, kept when moving back a page after a delete. */
  filters: HistoryFilters
  /** Text of the active filters ("del 1 al 15 de noviembre · Lectura"). */
  filterSummary: string | null
}

function getCountText(total: number, filterSummary: string | null): string {
  if (filterSummary) {
    const count = total === 1 ? '1 sesión' : `${total} sesiones`
    return `${count} · ${filterSummary}`
  }
  return total === 1 ? '1 sesión guardada' : `${total} sesiones guardadas`
}

export function SessionList({
  sessions,
  total,
  page,
  now,
  timeZone,
  filters,
  filterSummary,
}: SessionListProps) {
  const groups = groupByDay(sessions, timeZone)
  // Deleting the only session of a later page sends the user one page back,
  // with the same filters.
  const previousPageHref =
    sessions.length === 1 && page > 1 ? getHistoryHref(page - 1, filters) : null

  return (
    <div className="flex flex-col gap-6">
      <p
        id={SESSION_LIST_SUMMARY_ID}
        tabIndex={-1}
        aria-live="polite"
        className="text-muted-foreground focus-visible:ring-ring/50 rounded-sm text-sm outline-none focus-visible:ring-3"
      >
        {getCountText(total, filterSummary)}
      </p>
      {groups.map(({ day, items }) => {
        const headingId = `history-day-${day}`
        const dayPhrase = formatDayPhrase(day, now, timeZone)
        return (
          <section
            key={day}
            aria-labelledby={headingId}
            className="flex flex-col gap-2"
          >
            <h2 id={headingId} className="text-base font-medium">
              {formatDayHeading(day, now, timeZone)}
            </h2>
            <ul className="bg-card divide-y rounded-xl border">
              {items.map((session) => (
                <SessionRow
                  key={session.id}
                  session={session}
                  dayPhrase={dayPhrase}
                  timeZone={timeZone}
                  previousPageHref={previousPageHref}
                />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

type SessionRowProps = {
  session: SessionListItem
  dayPhrase: string
  timeZone: string
  previousPageHref: string | null
}

function SessionRow({
  session,
  dayPhrase,
  timeZone,
  previousPageHref,
}: SessionRowProps) {
  const startTime = formatTimeOfDay(session.startedAt, timeZone)
  const endTime = formatTimeOfDay(session.endedAt, timeZone)
  const duration = formatDuration(session.durationSeconds)

  return (
    <li className="flex items-start gap-3 py-2 pr-1 pl-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-1">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="font-medium tabular-nums">
            <time dateTime={session.startedAt}>{startTime}</time>
            <span aria-hidden="true"> – </span>
            <span className="sr-only"> a </span>
            <time dateTime={session.endedAt}>{endTime}</time>
          </span>
          <span className="tabular-nums">
            <span className="sr-only">Duración: </span>
            {duration}
          </span>
        </p>
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm">
          <span>
            <span className="sr-only">Modo: </span>
            {SESSION_MODE_LABELS[session.mode]}
          </span>
          <span className="flex min-w-0 items-center gap-1.5">
            {session.category ? (
              <span
                aria-hidden="true"
                style={{ backgroundColor: session.category.color }}
                className="size-2.5 shrink-0 rounded-full"
              />
            ) : null}
            <span className="sr-only">Categoría: </span>
            <span className="truncate">
              {session.category?.name ?? NO_CATEGORY_LABEL}
            </span>
          </span>
        </p>
        {session.note ? (
          <p
            title={session.note}
            className="text-muted-foreground line-clamp-2 text-sm break-words"
          >
            <span className="sr-only">Nota: </span>
            {session.note}
          </p>
        ) : null}
      </div>
      <DeleteSessionDialog
        sessionId={session.id}
        dayPhrase={dayPhrase}
        startTime={startTime}
        duration={duration}
        previousPageHref={previousPageHref}
      />
    </li>
  )
}
