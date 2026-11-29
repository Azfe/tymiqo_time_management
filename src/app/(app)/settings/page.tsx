import type { Metadata } from 'next'
import { PageHeader } from '@/components/layout/page-header'

export const metadata: Metadata = {
  title: 'Ajustes',
}

export default function SettingsPage() {
  return (
    <PageHeader
      title="Ajustes"
      description="Aquí podrás ajustar tus objetivos, el Pomodoro y tu zona horaria."
    />
  )
}
