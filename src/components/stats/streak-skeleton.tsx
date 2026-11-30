import { StreakFrame } from '@/components/stats/streak-card'
import { Skeleton } from '@/components/ui/skeleton'

// bg-muted is almost the same colour as the background, so the blocks use a
// tinted foreground token to stay visible (as in PageSkeleton).
const BLOCK = 'bg-foreground/10'

/** Shape of `StreakCard` while the sessions load. */
export function StreakSkeleton() {
  return (
    <div className="motion-reduce:[&_*]:animate-none">
      <StreakFrame>
        <div
          role="status"
          aria-label="Cargando tu racha"
          className="flex flex-col gap-3"
        >
          <Skeleton className={`${BLOCK} h-8 w-24 sm:h-9`} />
          <Skeleton className={`${BLOCK} h-5 w-full max-w-72`} />
          <Skeleton className={`${BLOCK} h-5 w-40`} />
        </div>
      </StreakFrame>
    </div>
  )
}
