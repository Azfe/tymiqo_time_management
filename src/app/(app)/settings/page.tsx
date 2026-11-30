import { Suspense } from 'react'
import type { Metadata } from 'next'
import { PageHeader } from '@/components/layout/page-header'
import { PomodoroSettingsCard } from '@/components/settings/pomodoro-settings-card'
import { PomodoroSettingsForm } from '@/components/settings/pomodoro-settings-form'
import { PomodoroSettingsSkeleton } from '@/components/settings/pomodoro-settings-skeleton'
import { getSettings } from '@/lib/data/settings'

export const metadata: Metadata = {
  title: 'Ajustes',
}

export default function SettingsPage() {
  // The header is static; the settings read the session, so each section
  // streams in behind its own Suspense boundary (Cache Components).
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Ajustes"
        description="Aquí podrás ajustar tus objetivos, el Pomodoro y tu zona horaria."
      />
      <Suspense fallback={<PomodoroSettingsSkeleton />}>
        <PomodoroSettings />
      </Suspense>
    </div>
  )
}

async function PomodoroSettings() {
  const { pomodoro } = await getSettings()
  return (
    <PomodoroSettingsCard>
      <PomodoroSettingsForm settings={pomodoro} />
    </PomodoroSettingsCard>
  )
}
