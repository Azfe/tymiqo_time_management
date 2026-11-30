import { PeriodTotalsCard } from '@/components/stats/period-totals'
import { Skeleton } from '@/components/ui/skeleton'

// bg-muted is almost the same colour as the background, so the blocks use a
// tinted foreground token to stay visible (as in PageSkeleton).
const BLOCK = 'bg-foreground/10'

/** Shape of `PeriodTotals` while the sessions load. */
export function PeriodTotalsSkeleton() {
  return (
    <div className="motion-reduce:[&_*]:animate-none">
      <PeriodTotalsCard>
        <div
          role="status"
          aria-label="Cargando tu tiempo"
          className="grid grid-cols-2 gap-4"
        >
          {[0, 1].map((item) => (
            <div key={item} className="flex flex-col gap-2">
              <Skeleton className={`${BLOCK} h-5 w-20`} />
              <Skeleton className={`${BLOCK} h-8 w-28 sm:h-9`} />
            </div>
          ))}
        </div>
      </PeriodTotalsCard>
    </div>
  )
}
