import type { ReactNode } from 'react'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDuration } from '@/lib/time/format'
import type { Streak } from '@/lib/time/streak'
import { cn } from '@/lib/utils'

/** Frame of the streak card, shared with its skeleton. */
export function StreakFrame({ children }: { children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg">Racha</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">{children}</CardContent>
    </Card>
  )
}

/** "1 día", "12 días" or "365+ días", and the matching "seguido(s)". */
function describeStreak({ days, reachesWindowStart }: Streak) {
  const singular = days === 1 && !reachesWindowStart
  return {
    count: `${days}${reachesWindowStart ? '+' : ''} ${singular ? 'día' : 'días'}`,
    rest: singular
      ? 'seguido cumpliendo tu objetivo diario'
      : 'seguidos cumpliendo tu objetivo diario',
  }
}

type StreakCardProps = {
  /** `null` when the user has no daily goal. */
  streak: Streak | null
  dailyGoalMinutes: number | null
}

/** Consecutive days meeting the daily goal (RF-20). */
export function StreakCard({ streak, dailyGoalMinutes }: StreakCardProps) {
  if (streak === null || dailyGoalMinutes === null) {
    return (
      <StreakFrame>
        <p className="text-muted-foreground">
          Define un objetivo diario para ver tu racha.
        </p>
        <Link
          href="/settings"
          className={cn(
            buttonVariants({ variant: 'outline' }),
            'h-11 self-start px-4',
          )}
        >
          Ir a Ajustes
        </Link>
      </StreakFrame>
    )
  }

  const { count, rest } = describeStreak(streak)
  return (
    <StreakFrame>
      {streak.days === 0 ? (
        <p>Hoy es un buen día para empezar una racha.</p>
      ) : (
        <>
          <p>
            <span className="block text-2xl font-semibold tabular-nums sm:text-3xl">
              {count}
            </span>{' '}
            {rest}
          </p>
          <p className="text-muted-foreground text-sm">
            {streak.todayMet
              ? 'Hoy ya cuenta.'
              : 'Si hoy llegas a tu objetivo, sumarás un día más.'}
          </p>
        </>
      )}
      <p className="text-muted-foreground text-sm">
        Objetivo diario: {formatDuration(dailyGoalMinutes * 60)}
      </p>
    </StreakFrame>
  )
}
