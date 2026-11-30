import { Suspense } from 'react'
import type { Metadata } from 'next'
import { PageHeader } from '@/components/layout/page-header'
import { TimerCard } from '@/components/timer/timer-card'
import { TimerCardSkeleton } from '@/components/timer/timer-card-skeleton'
import { getCategories } from '@/lib/data/categories'
import { getSettings } from '@/lib/data/settings'

export const metadata: Metadata = {
  title: 'Panel',
}

export default function DashboardPage() {
  // The header is static; the timer needs the user's categories and
  // Pomodoro settings, so it streams in behind its own Suspense boundary
  // (Cache Components).
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tu panel"
        description="Aquí verás tu temporizador y tu progreso."
      />
      <Suspense fallback={<TimerCardSkeleton />}>
        <Timer />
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
