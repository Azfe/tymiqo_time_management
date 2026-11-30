import { Skeleton } from '@/components/ui/skeleton'

/** Placeholder with the shape of `SessionNoteField` (label, box, counter). */
export function SessionNoteFieldSkeleton() {
  return (
    <div className="flex flex-col gap-2 motion-reduce:[&_*]:animate-none">
      <Skeleton className="bg-foreground/10 h-3.5 w-28" />
      <Skeleton className="bg-foreground/10 h-16 w-full rounded-lg" />
      <Skeleton className="bg-foreground/10 h-4 w-24" />
    </div>
  )
}
