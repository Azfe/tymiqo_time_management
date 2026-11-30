import type { Metadata } from 'next'
import { PageHeader } from '@/components/layout/page-header'
import { StopwatchCard } from '@/components/timer/stopwatch-card'

export const metadata: Metadata = {
  title: 'Panel',
}

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tu panel"
        description="Aquí verás tu temporizador y tu progreso."
      />
      <StopwatchCard />
    </div>
  )
}
