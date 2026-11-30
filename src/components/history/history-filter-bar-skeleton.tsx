import { Skeleton } from '@/components/ui/skeleton'

const BLOCK = 'bg-foreground/10'
const FIELDS = ['', '', 'sm:col-span-2 lg:col-span-1']

/** Placeholder with the shape of the history filter bar. */
export function HistoryFilterBarSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="bg-card grid gap-4 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_auto] motion-reduce:[&_*]:animate-none"
    >
      {FIELDS.map((className, index) => (
        <div key={index} className={`flex flex-col gap-2 ${className}`}>
          <Skeleton className={`${BLOCK} h-4 w-20`} />
          <Skeleton className={`${BLOCK} h-11 w-full`} />
        </div>
      ))}
      <div className="flex sm:col-span-2 sm:justify-end lg:col-span-1 lg:mt-6">
        <Skeleton className={`${BLOCK} h-11 w-full sm:w-24`} />
      </div>
    </div>
  )
}
