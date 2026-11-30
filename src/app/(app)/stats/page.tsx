import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ChartColumn } from 'lucide-react'
import { EmptyState } from '@/components/layout/empty-state'
import { PageHeader } from '@/components/layout/page-header'
import { CategorySplitCard } from '@/components/stats/category-split-card'
import { CategorySplitSkeleton } from '@/components/stats/category-split-skeleton'
import { DailyTotalsCard } from '@/components/stats/daily-totals-card'
import { DailyTotalsSkeleton } from '@/components/stats/daily-totals-skeleton'
import { PeriodTotals } from '@/components/stats/period-totals'
import { PeriodTotalsSkeleton } from '@/components/stats/period-totals-skeleton'
import { StreakCard } from '@/components/stats/streak-card'
import { StreakSkeleton } from '@/components/stats/streak-skeleton'
import { buttonVariants } from '@/components/ui/button'
import { getSettings } from '@/lib/data/settings'
import { getStatsData } from '@/lib/data/stats'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Estadísticas',
}

export default function StatsPage() {
  // The header is static; the statistics depend on the user's sessions and
  // the request time, so they stream in behind a Suspense boundary
  // (Cache Components).
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Estadísticas"
        description="Aquí verás cómo repartes tu tiempo día a día."
      />
      <Suspense
        fallback={
          <div className="flex flex-col gap-6">
            <PeriodTotalsSkeleton />
            <DailyTotalsSkeleton />
            <div className="grid items-start gap-6 lg:grid-cols-2">
              <CategorySplitSkeleton />
              <StreakSkeleton />
            </div>
          </div>
        }
      >
        <StatsContent />
      </Suspense>
    </div>
  )
}

async function StatsContent() {
  const settings = await getSettings()
  // Request time, read after the cookies so it is never prerendered.
  const now = new Date()
  const stats = await getStatsData(
    now,
    settings.timezone,
    settings.dailyGoalMinutes,
  )
  const hasTime = stats.lastDays.some((day) => day.seconds > 0)

  return (
    <div className="flex flex-col gap-6">
      <PeriodTotals totals={stats.totals} goals={settings} />
      {hasTime ? (
        <DailyTotalsCard
          days={stats.lastDays}
          now={now}
          timeZone={settings.timezone}
        />
      ) : (
        <EmptyState
          icon={ChartColumn}
          title="Aún no hay tiempo registrado esta semana"
          description="Cuando guardes una sesión, verás aquí tus horas de cada día."
          action={
            <Link
              href="/dashboard"
              className={cn(buttonVariants(), 'h-11 px-5')}
            >
              Empezar una sesión
            </Link>
          }
        />
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <CategorySplitCard shares={stats.categorySplit} />
        <StreakCard
          streak={stats.streak}
          dailyGoalMinutes={settings.dailyGoalMinutes}
        />
      </div>
    </div>
  )
}
