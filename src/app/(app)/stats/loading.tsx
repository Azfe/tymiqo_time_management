import { DailyTotalsSkeleton } from '@/components/stats/daily-totals-skeleton'
import { PeriodTotalsSkeleton } from '@/components/stats/period-totals-skeleton'
import { Skeleton } from '@/components/ui/skeleton'

export default function StatsLoading() {
  return (
    <div className="flex flex-col gap-6 motion-reduce:[&_*]:animate-none">
      <div className="flex flex-col gap-2">
        <Skeleton className="bg-foreground/10 h-8 w-40" />
        <Skeleton className="bg-foreground/10 h-5 w-full max-w-80" />
      </div>
      <PeriodTotalsSkeleton />
      <DailyTotalsSkeleton />
    </div>
  )
}
