import type { ReactNode } from 'react'
import {
  DailyChart,
  type DailyChartDatum,
} from '@/components/stats/daily-chart'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  formatWeekdayLong,
  formatWeekdayShort,
  getDayKey,
} from '@/lib/time/days'
import { formatDuration } from '@/lib/time/format'
import type { DailyTotal } from '@/lib/time/totals'

const TITLE_ID = 'daily-totals-title'

/** Frame of the last-7-days card, shared with its skeleton. */
export function DailyTotalsFrame({ children }: { children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id={TITLE_ID} className="text-lg">
            Últimos 7 días
          </h2>
        </CardTitle>
        <CardDescription>Tiempo de foco de cada día.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">{children}</CardContent>
    </Card>
  )
}

type DailyTotalsCardProps = {
  days: DailyTotal[]
  /** Request time, computed on the server, to mark today. */
  now: Date
  timeZone: string
}

/**
 * Hours per day for the last 7 days (RF-18): a bar chart plus the same data
 * as a list, so it never depends on the chart alone.
 */
export function DailyTotalsCard({ days, now, timeZone }: DailyTotalsCardProps) {
  // Labels depend on the time, so they are computed here, on the server.
  const today = getDayKey(now, timeZone)
  const data: DailyChartDatum[] = days.map(({ day, seconds }) => ({
    day,
    seconds,
    shortLabel: formatWeekdayShort(day, now, timeZone),
    longLabel: formatWeekdayLong(day, now, timeZone),
    isToday: day === today,
  }))

  return (
    <DailyTotalsFrame>
      <DailyChart
        days={data}
        label="Gráfico de barras con las horas de cada uno de los últimos 7 días. Los datos están en la lista que sigue."
      />
      <ul
        aria-labelledby={TITLE_ID}
        className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2"
      >
        {data.map(({ day, longLabel, seconds }) => (
          <li key={day} className="flex justify-between gap-4">
            <span className={day === today ? 'font-medium' : undefined}>
              {longLabel}
            </span>
            <span className="tabular-nums">{formatDuration(seconds)}</span>
          </li>
        ))}
      </ul>
    </DailyTotalsFrame>
  )
}
