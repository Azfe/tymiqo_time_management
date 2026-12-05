'use client'

import { useEffect, useRef } from 'react'
import {
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { CategorySelect } from '@/components/categories/category-select'
import { CategorySelectSkeleton } from '@/components/categories/category-select-skeleton'
import { BlockNoticeSettings } from '@/components/timer/block-notice-settings'
import { DiscardSessionDialog } from '@/components/timer/discard-session-dialog'
import { TimeDisplay } from '@/components/timer/time-display'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useBlockNotices } from '@/hooks/use-block-notices'
import { usePomodoro } from '@/hooks/use-pomodoro'
import { useDocumentTitle } from '@/hooks/use-document-title'
import type { Category } from '@/lib/data/categories'
import { formatCountdown } from '@/lib/time/format'
import {
  getPomodoroStage,
  type PomodoroDurations,
  type PomodoroState,
} from '@/lib/time/pomodoro'

const BUTTON = 'h-11 flex-1 gap-2 px-4 sm:flex-none'

function stageLabel(state: PomodoroState): string {
  switch (getPomodoroStage(state)) {
    case 'focus':
      return 'Foco'
    case 'shortBreak':
      return 'Descanso corto'
    case 'longBreak':
      return 'Descanso largo'
    case 'waiting':
      return 'Listo para el siguiente foco'
    case 'idle':
      return 'Listo para empezar'
  }
}

function progressText(
  state: PomodoroState,
  { current, total }: { current: number; total: number },
): string {
  const stage = getPomodoroStage(state)
  if (stage === 'shortBreak' || stage === 'longBreak') {
    return `Bloque ${current} de ${total} completado`
  }
  if (stage === 'focus') return `Bloque ${current} de ${total}`
  return `Siguiente: bloque ${current} de ${total}`
}

function unsavedText(count: number): string {
  return count === 1
    ? '1 bloque de foco sin guardar'
    : `${count} bloques de foco sin guardar`
}

type Handlers = {
  start: () => void
  pause: () => void
  resume: () => void
}

/** Start, pause and resume share one button, so focus stays on it. */
function primaryAction(
  state: PomodoroState,
  { start, pause, resume }: Handlers,
): { label: string; icon: LucideIcon; onClick: () => void } {
  switch (state.status) {
    case 'idle':
    case 'waiting':
      return { label: 'Empezar foco', icon: Play, onClick: start }
    case 'running':
      return { label: 'Pausar', icon: Pause, onClick: pause }
    case 'paused':
      return { label: 'Reanudar', icon: Play, onClick: resume }
  }
}

type PomodoroPanelProps = {
  categories: Category[]
  durations: PomodoroDurations
}

/**
 * Pomodoro tab of the timer card (RF-10, RF-13): focus and break blocks
 * with a countdown. Finished focus blocks are saved automatically; the
 * ones that could not be saved stay here until they are. Each block end
 * plays a chime and, in a hidden tab, shows a notification (RF-12).
 */
export function PomodoroPanel({ categories, durations }: PomodoroPanelProps) {
  const notices = useBlockNotices()
  const {
    state,
    remainingSeconds,
    progress,
    categoryId,
    selectCategory,
    isSaving,
    announcement,
    start,
    pause,
    resume,
    skipBreak,
    stop,
    retrySave,
    discardPending,
  } = usePomodoro(categories, durations, { onPhaseEnd: notices.notify })
  const primaryButtonRef = useRef<HTMLButtonElement>(null)
  const hasBlock = state?.status === 'running' || state?.status === 'paused'
  const isBreak = hasBlock && state.block.phase !== 'focus'
  const inCycle = state !== null && state.status !== 'idle'
  const pendingCount = state?.pending.length ?? 0

  useDocumentTitle(
    state && inCycle
      ? hasBlock
        ? `${formatCountdown(remainingSeconds)} · ${stageLabel(state)} — Tymiqo`
        : `${stageLabel(state)} — Tymiqo`
      : null,
  )

  // Stopping or skipping removes the focused button: keep keyboard users
  // on the primary button.
  const status = state?.status
  const previousStatus = useRef(status)
  useEffect(() => {
    if (
      previousStatus.current !== status &&
      document.activeElement === document.body
    ) {
      primaryButtonRef.current?.focus()
    }
    previousStatus.current = status
  }, [status])

  if (!state || notices.sound === null) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <Skeleton className="bg-foreground/10 h-5 w-24 motion-reduce:animate-none" />
          <TimeDisplay seconds={null} />
          <Skeleton className="bg-foreground/10 h-5 w-32 motion-reduce:animate-none" />
        </div>
        <CategorySelectSkeleton />
        <div className="flex gap-3">
          <Skeleton className="bg-foreground/10 h-11 flex-1 rounded-lg motion-reduce:animate-none sm:w-36 sm:flex-none" />
        </div>
        <div className="border-t pt-4">
          <Skeleton className="bg-foreground/10 h-11 w-64 max-w-full rounded-lg motion-reduce:animate-none" />
        </div>
      </div>
    )
  }

  // Clicks on start and resume let the chime play when the block ends.
  const primary = primaryAction(state, {
    start: () => {
      notices.unlockSound()
      start()
    },
    pause,
    resume: () => {
      notices.unlockSound()
      resume()
    },
  })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-primary-text text-sm font-medium">
          {stageLabel(state)}
          {state.status === 'paused' ? ' · En pausa' : null}
        </p>
        <TimeDisplay seconds={remainingSeconds} countdown />
        <p className="text-muted-foreground">{progressText(state, progress)}</p>
      </div>

      {/* One active session: the category is fixed for the whole cycle. */}
      <CategorySelect
        categories={categories}
        value={categoryId}
        onValueChange={selectCategory}
        disabled={inCycle}
      />

      {pendingCount > 0 ? (
        <div className="bg-muted/60 flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            {isSaving ? 'Guardando tu foco…' : unsavedText(pendingCount)}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className={BUTTON}
              disabled={isSaving}
              focusableWhenDisabled
              onClick={retrySave}
            >
              {isSaving ? (
                <Loader2
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
              ) : (
                <RotateCcw aria-hidden="true" />
              )}
              {isSaving ? 'Guardando…' : 'Reintentar'}
            </Button>
            {state.status === 'idle' && !isSaving ? (
              <DiscardSessionDialog
                onDiscard={discardPending}
                trigger={
                  <Button variant="ghost" className={BUTTON}>
                    <Trash2 aria-hidden="true" />
                    Descartar
                  </Button>
                }
              />
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button
          key="primary"
          ref={primaryButtonRef}
          className={BUTTON}
          onClick={primary.onClick}
        >
          <primary.icon aria-hidden="true" />
          {primary.label}
        </Button>
        {isBreak ? (
          <Button
            key="skip"
            variant="outline"
            className={BUTTON}
            onClick={skipBreak}
          >
            <SkipForward aria-hidden="true" />
            Saltar descanso
          </Button>
        ) : null}
        {inCycle ? (
          <Button
            key="stop"
            variant="outline"
            className={BUTTON}
            onClick={stop}
          >
            <Square aria-hidden="true" />
            Detener
          </Button>
        ) : null}
      </div>

      <BlockNoticeSettings
        sound={notices.sound}
        setSound={notices.setSound}
        permission={notices.permission}
        requestPermission={notices.requestPermission}
      />

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  )
}
