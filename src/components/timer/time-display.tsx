import { Skeleton } from '@/components/ui/skeleton'
import { formatClock, formatSpokenDuration } from '@/lib/time/format'

type TimeDisplayProps = {
  /** `null` while the stored timer has not been read yet. */
  seconds: number | null
}

const TIME_CLASSES =
  'text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl'

export function TimeDisplay({ seconds }: TimeDisplayProps) {
  if (seconds === null) {
    return (
      <div role="status" aria-label="Cargando el cronómetro">
        <Skeleton className="bg-foreground/10 h-12 w-56 motion-reduce:animate-none sm:h-15 sm:w-72" />
      </div>
    )
  }

  // role="timer" is not announced on every change (implicit aria-live off).
  return (
    <p
      role="timer"
      aria-label={`Tiempo: ${formatSpokenDuration(seconds)}`}
      className={TIME_CLASSES}
    >
      {formatClock(seconds)}
    </p>
  )
}
