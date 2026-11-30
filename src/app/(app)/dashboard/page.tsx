import { Suspense } from 'react'
import type { Metadata } from 'next'
import { PageHeader } from '@/components/layout/page-header'
import { StopwatchCard } from '@/components/timer/stopwatch-card'
import { StopwatchCardSkeleton } from '@/components/timer/stopwatch-card-skeleton'
import { getCategories } from '@/lib/data/categories'

export const metadata: Metadata = {
  title: 'Panel',
}

export default function DashboardPage() {
  // The header is static; the stopwatch needs the user's categories, so it
  // streams in behind its own Suspense boundary (Cache Components).
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tu panel"
        description="Aquí verás tu temporizador y tu progreso."
      />
      <Suspense fallback={<StopwatchCardSkeleton />}>
        <Stopwatch />
      </Suspense>
    </div>
  )
}

async function Stopwatch() {
  const categories = await getCategories()
  return <StopwatchCard categories={categories} />
}
