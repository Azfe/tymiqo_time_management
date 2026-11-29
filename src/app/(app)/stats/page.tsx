import type { Metadata } from 'next'
import { PageHeader } from '@/components/layout/page-header'

export const metadata: Metadata = {
  title: 'Estadísticas',
}

export default function StatsPage() {
  return (
    <PageHeader
      title="Estadísticas"
      description="Aquí verás cómo repartes tu tiempo día a día."
    />
  )
}
