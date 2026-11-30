import { Skeleton } from '@/components/ui/skeleton'

/** Placeholder with the shape of `CategorySelect` (label + trigger). */
export function CategorySelectSkeleton() {
  return (
    <div className="flex flex-col gap-2 motion-reduce:[&_*]:animate-none">
      <Skeleton className="bg-foreground/10 h-3.5 w-20" />
      <Skeleton className="bg-foreground/10 h-11 w-full rounded-lg sm:w-72" />
    </div>
  )
}
