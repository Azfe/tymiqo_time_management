'use client'

import { useState } from 'react'
import { PomodoroPanel } from '@/components/timer/pomodoro-panel'
import { StopwatchPanel } from '@/components/timer/stopwatch-panel'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useActiveTimer, type TimerMode } from '@/hooks/use-active-timer'
import type { Category } from '@/lib/data/categories'
import type { PomodoroDurations } from '@/lib/time/pomodoro'

const TAB_LIST =
  'w-full group-data-horizontal/tabs:h-auto sm:w-fit [&>[data-slot=tabs-trigger]]:h-11 [&>[data-slot=tabs-trigger]]:px-4'

function isTimerMode(value: unknown): value is TimerMode {
  return value === 'free' || value === 'pomodoro'
}

type TimerCardProps = {
  categories: Category[]
  pomodoro: PomodoroDurations
}

/**
 * Stopwatch and Pomodoro tabs. Only one timer can be active (business
 * rule 1): while one is, the tabs are locked on it, also after a reload.
 * While idle, the chosen tab lives in memory.
 */
export function TimerCard({ categories, pomodoro }: TimerCardProps) {
  const { ready, activeMode } = useActiveTimer()
  const [chosenMode, setChosenMode] = useState<TimerMode>('free')
  const mode = activeMode ?? chosenMode
  const locked = !ready || activeMode !== null

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg">Temporizador</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs
          value={mode}
          onValueChange={(value, { reason }) => {
            if (reason === 'none' && isTimerMode(value)) setChosenMode(value)
          }}
          className="gap-6"
        >
          <TabsList aria-label="Tipo de temporizador" className={TAB_LIST}>
            <TabsTrigger value="free" disabled={locked && mode !== 'free'}>
              Cronómetro
            </TabsTrigger>
            <TabsTrigger
              value="pomodoro"
              disabled={locked && mode !== 'pomodoro'}
            >
              Pomodoro
            </TabsTrigger>
          </TabsList>
          <TabsContent value="free" className="text-base">
            <StopwatchPanel categories={categories} />
          </TabsContent>
          <TabsContent value="pomodoro" className="text-base">
            <PomodoroPanel categories={categories} durations={pomodoro} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
