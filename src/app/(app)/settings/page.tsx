import { Suspense } from 'react'
import type { Metadata } from 'next'
import { PageHeader } from '@/components/layout/page-header'
import { GoalsSettingsCard } from '@/components/settings/goals-settings-card'
import { GoalsSettingsForm } from '@/components/settings/goals-settings-form'
import { GoalsSettingsSkeleton } from '@/components/settings/goals-settings-skeleton'
import { PomodoroSettingsCard } from '@/components/settings/pomodoro-settings-card'
import { PomodoroSettingsForm } from '@/components/settings/pomodoro-settings-form'
import { PomodoroSettingsSkeleton } from '@/components/settings/pomodoro-settings-skeleton'
import { ThemeSettingsCard } from '@/components/settings/theme-settings-card'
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
        description="Ajusta tus objetivos, el Pomodoro y la apariencia."
      />
      <Suspense fallback={<GoalsSettingsSkeleton />}>
        <GoalsSettings />
      </Suspense>
      <Suspense fallback={<PomodoroSettingsSkeleton />}>
        <PomodoroSettings />
      </Suspense>
      <ThemeSettingsCard />
    </div>
  )
}

async function GoalsSettings() {
  const { dailyGoalMinutes, weeklyGoalMinutes } = await getSettings()
  return (
    <GoalsSettingsCard>
      <GoalsSettingsForm goals={{ dailyGoalMinutes, weeklyGoalMinutes }} />
    </GoalsSettingsCard>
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
