import type { Metadata } from 'next'
import { PageHeader } from '@/components/layout/page-header'

export const metadata: Metadata = {
  title: 'Panel',
}

export default function DashboardPage() {
  return (
    <PageHeader
      title="Tu panel"
      description="Aquí verás tu temporizador y tu progreso."
    />
  )
}
