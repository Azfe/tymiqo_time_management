import { GoalsSettingsSkeleton } from '@/components/settings/goals-settings-skeleton'
import { PomodoroSettingsSkeleton } from '@/components/settings/pomodoro-settings-skeleton'
import { Skeleton } from '@/components/ui/skeleton'

export default function SettingsLoading() {
  return (
    <div className="flex flex-col gap-6 motion-reduce:[&_*]:animate-none">
      <div className="flex flex-col gap-2">
        <Skeleton className="bg-foreground/10 h-8 w-40" />
        <Skeleton className="bg-foreground/10 h-5 w-full max-w-80" />
      </div>
      <GoalsSettingsSkeleton />
      <PomodoroSettingsSkeleton />
    </div>
  )
}
