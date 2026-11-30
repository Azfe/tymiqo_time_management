import { Skeleton } from '@/components/ui/skeleton'
import {
  formatClock,
  formatCountdown,
  formatSpokenDuration,
} from '@/lib/time/format'

type TimeDisplayProps = {
  /** `null` while the stored timer has not been read yet. */
  seconds: number | null
  /** Time left (`MM:SS`) instead of elapsed time (`HH:MM:SS`). */
  countdown?: boolean
}

const TIME_CLASSES =
  'text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl'

export function TimeDisplay({ seconds, countdown = false }: TimeDisplayProps) {
  if (seconds === null) {
    return (
      <div role="status" aria-label="Cargando el temporizador">
        <Skeleton className="bg-foreground/10 h-12 w-56 motion-reduce:animate-none sm:h-15 sm:w-72" />
      </div>
    )
  }

  const label = countdown ? 'Tiempo restante' : 'Tiempo'

  // role="timer" is not announced on every change (implicit aria-live off).
  return (
    <p
      role="timer"
      aria-label={`${label}: ${formatSpokenDuration(seconds)}`}
      className={TIME_CLASSES}
    >
      {countdown ? formatCountdown(seconds) : formatClock(seconds)}
    </p>
  )
}
