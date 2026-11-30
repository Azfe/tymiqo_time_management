import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHeader } from '@/components/layout/page-header'
import { PeriodTotals } from '@/components/stats/period-totals'
import { PeriodTotalsSkeleton } from '@/components/stats/period-totals-skeleton'
import { TimerCard } from '@/components/timer/timer-card'
import { TimerCardSkeleton } from '@/components/timer/timer-card-skeleton'
import { buttonVariants } from '@/components/ui/button'
import { getCategories } from '@/lib/data/categories'
import { getSettings } from '@/lib/data/settings'
import { getPeriodTotalsData } from '@/lib/data/stats'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Panel',
}

export default function DashboardPage() {
  // The header is static; the timer (categories and Pomodoro settings) and
  // the time summary (sessions) stream in behind their own Suspense
  // boundaries (Cache Components).
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tu panel"
        description="Aquí verás tu temporizador y tu progreso."
      />
      <Suspense fallback={<TimerCardSkeleton />}>
        <Timer />
      </Suspense>
      <Suspense fallback={<PeriodTotalsSkeleton />}>
        <TimeSummary />
      </Suspense>
    </div>
  )
}

async function Timer() {
  const [categories, settings] = await Promise.all([
    getCategories(),
    getSettings(),
  ])
  return <TimerCard categories={categories} pomodoro={settings.pomodoro} />
}

async function TimeSummary() {
  const settings = await getSettings()
  // Request time, read after the cookies so it is never prerendered.
  const now = new Date()
  const totals = await getPeriodTotalsData(now, settings.timezone)
  return (
    <PeriodTotals
      totals={totals}
      goals={settings}
      footer={
        <Link
          href="/stats"
          className={cn(
            buttonVariants({ variant: 'outline' }),
            'h-11 self-start px-4',
          )}
        >
          Ver estadísticas
        </Link>
      }
    />
  )
}
