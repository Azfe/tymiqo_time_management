import { GOAL_FIELDS } from '@/components/settings/goal-fields'
import { GoalsSettingsCard } from '@/components/settings/goals-settings-card'
import { Skeleton } from '@/components/ui/skeleton'

// bg-muted is almost the same colour as the background, so the blocks use a
// tinted foreground token to stay visible (as in PageSkeleton).
const BLOCK = 'bg-foreground/10'

/** Shape of the goals form while the settings load. */
export function GoalsSettingsSkeleton() {
  return (
    <GoalsSettingsCard>
      <div
        role="status"
        aria-label="Cargando tus objetivos"
        className="flex flex-col gap-5 motion-reduce:[&_*]:animate-none"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {GOAL_FIELDS.map(({ name }) => (
            <div key={name} className="flex flex-col gap-2">
              <Skeleton className={`${BLOCK} h-4 w-44`} />
              <Skeleton className={`${BLOCK} h-11 w-full rounded-lg`} />
              <Skeleton className={`${BLOCK} h-5 w-full max-w-64`} />
            </div>
          ))}
        </div>
        <Skeleton className={`${BLOCK} h-5 w-full max-w-80`} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Skeleton className={`${BLOCK} h-11 w-full rounded-lg sm:w-24`} />
        </div>
      </div>
    </GoalsSettingsCard>
  )
}
