import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDuration } from '@/lib/time/format'
import type { PeriodTotals as PeriodTotalsData } from '@/lib/time/totals'

const TITLE_ID = 'period-totals-title'

/** Frame of the today / this week summary, shared with its skeleton. */
export function PeriodTotalsCard({
  children,
  footer,
}: {
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id={TITLE_ID} className="text-lg">
            Tu tiempo
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {children}
        {footer}
      </CardContent>
    </Card>
  )
}

type PeriodTotalsProps = {
  totals: PeriodTotalsData
  /** Optional action below the figures (e.g. a link to the stats page). */
  footer?: ReactNode
}

/** Active time today and this week (RF-17). */
export function PeriodTotals({ totals, footer }: PeriodTotalsProps) {
  const items = [
    { label: 'Hoy', seconds: totals.todaySeconds },
    { label: 'Esta semana', seconds: totals.weekSeconds },
  ]
  return (
    <PeriodTotalsCard footer={footer}>
      <dl aria-labelledby={TITLE_ID} className="grid grid-cols-2 gap-4">
        {items.map(({ label, seconds }) => (
          <div key={label} className="flex flex-col gap-1">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums sm:text-3xl">
              {formatDuration(seconds)}
            </dd>
          </div>
        ))}
      </dl>
    </PeriodTotalsCard>
  )
}
