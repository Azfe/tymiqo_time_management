import Link from 'next/link'
import { CircleCheck } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { formatDuration } from '@/lib/time/format'
import { getGoalProgress } from '@/lib/time/goal-progress'

const COPY = {
  day: {
    name: 'Objetivo diario',
    reached: 'Objetivo de hoy cumplido',
    define: 'Define un objetivo diario',
  },
  week: {
    name: 'Objetivo semanal',
    reached: 'Objetivo de la semana cumplido',
    define: 'Define un objetivo semanal',
  },
} as const

// Thicker track than the shadcn default, the chart colour for the fill and
// no width animation when the user prefers reduced motion.
const BAR_CLASSES =
  '[&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-indicator]]:bg-ring motion-reduce:[&_*]:transition-none'

type GoalProgressProps = {
  /** Recorded time in the period, in seconds. */
  seconds: number
  /** The period's goal; `null` when the user has none. */
  goalMinutes: number | null
  period: keyof typeof COPY
}

/**
 * Progress towards the daily or weekly goal (RF-22): text with the time, the
 * goal and the real percentage, plus a bar that stops at 100 %. Without a
 * goal, a link to set one in Settings.
 */
export function GoalProgress({
  seconds,
  goalMinutes,
  period,
}: GoalProgressProps) {
  const copy = COPY[period]
  const progress = getGoalProgress(seconds, goalMinutes)

  if (progress === null) {
    return (
      <Link
        href="/settings"
        className="text-primary-text focus-visible:ring-ring/50 inline-flex min-h-11 w-fit items-center rounded-md text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3"
      >
        {copy.define}
      </Link>
    )
  }

  const summary = `${formatDuration(seconds)} de ${formatDuration(progress.goalSeconds)}`
  // Whole minutes still needed, rounded up so "0 min" is never shown.
  const remaining = formatDuration(
    Math.ceil(progress.remainingSeconds / 60) * 60,
  )

  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted-foreground text-sm tabular-nums">
        {summary} · {progress.percent} %
      </p>
      <Progress
        value={Math.min(progress.percent, 100)}
        aria-label={copy.name}
        aria-valuetext={`${summary}, ${progress.percent} %`}
        className={BAR_CLASSES}
      />
      {progress.reached ? (
        <p className="flex items-center gap-1.5 text-sm font-medium">
          <CircleCheck
            aria-hidden="true"
            className="text-ring size-4 shrink-0"
          />
          {copy.reached}
        </p>
      ) : (
        <p className="text-muted-foreground text-sm">Quedan {remaining}</p>
      )}
    </div>
  )
}
