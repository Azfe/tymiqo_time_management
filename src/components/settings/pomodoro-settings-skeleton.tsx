import { POMODORO_FIELDS } from '@/components/settings/pomodoro-fields'
import { PomodoroSettingsCard } from '@/components/settings/pomodoro-settings-card'
import { Skeleton } from '@/components/ui/skeleton'

// bg-muted is almost the same colour as the background, so the blocks use a
// tinted foreground token to stay visible (as in PageSkeleton).
const BLOCK = 'bg-foreground/10'

/** Shape of the Pomodoro settings form while the settings load. */
export function PomodoroSettingsSkeleton() {
  return (
    <PomodoroSettingsCard>
      <div
        role="status"
        aria-label="Cargando los ajustes del Pomodoro"
        className="flex flex-col gap-5 motion-reduce:[&_*]:animate-none"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {POMODORO_FIELDS.map(({ name }) => (
            <div key={name} className="flex flex-col gap-2">
              <Skeleton className={`${BLOCK} h-4 w-40`} />
              <Skeleton className={`${BLOCK} h-11 w-full rounded-lg`} />
            </div>
          ))}
        </div>
        <Skeleton className={`${BLOCK} h-5 w-full max-w-80`} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Skeleton className={`${BLOCK} h-11 w-full rounded-lg sm:w-64`} />
          <Skeleton className={`${BLOCK} h-11 w-full rounded-lg sm:w-24`} />
        </div>
      </div>
    </PomodoroSettingsCard>
  )
}
