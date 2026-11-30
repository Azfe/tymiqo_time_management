'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { CategorySelect } from '@/components/categories/category-select'
import { CategorySelectSkeleton } from '@/components/categories/category-select-skeleton'
import { DiscardSessionDialog } from '@/components/timer/discard-session-dialog'
import { SessionNoteField } from '@/components/timer/session-note-field'
import { SessionNoteFieldSkeleton } from '@/components/timer/session-note-field-skeleton'
import { TimeDisplay } from '@/components/timer/time-display'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useStopwatch } from '@/hooks/use-stopwatch'
import type { Category } from '@/lib/data/categories'
import type { StopwatchState } from '@/lib/time/stopwatch'

const BUTTON = 'h-11 flex-1 gap-2 px-4 sm:flex-none'

function statusText(status: StopwatchState['status'], isSaving: boolean) {
  switch (status) {
    case 'idle':
      return 'Listo para empezar'
    case 'running':
      return 'En marcha'
    case 'paused':
      return 'En pausa'
    case 'stopped':
      return isSaving
        ? 'Guardando la sesión…'
        : 'Esta sesión aún no se ha guardado.'
  }
}

type PrimaryHandlers = {
  start: () => void
  pause: () => void
  resume: () => void
}

/** Start, pause and resume share one button, so focus stays on it. */
function primaryAction(
  status: StopwatchState['status'],
  { start, pause, resume }: PrimaryHandlers,
): { label: string; icon: LucideIcon; onClick: () => void } | null {
  switch (status) {
    case 'idle':
      return { label: 'Empezar', icon: Play, onClick: start }
    case 'running':
      return { label: 'Pausar', icon: Pause, onClick: pause }
    case 'paused':
      return { label: 'Reanudar', icon: Play, onClick: resume }
    case 'stopped':
      return null
  }
}

type StopwatchCardProps = {
  categories: Category[]
}

export function StopwatchCard({ categories }: StopwatchCardProps) {
  const noteRef = useRef<HTMLTextAreaElement>(null)
  const {
    state,
    elapsedSeconds,
    categoryId,
    selectCategory,
    note,
    noteError,
    setNote,
    isSaving,
    announcement,
    start,
    pause,
    resume,
    stop,
    retrySave,
    discard,
  } = useStopwatch(categories, {
    // A save blocked by the note: take the user to the field and its error.
    onInvalidNote: () => noteRef.current?.focus(),
  })
  const primaryButtonRef = useRef<HTMLButtonElement>(null)
  const primary = state
    ? primaryAction(state.status, { start, pause, resume })
    : null
  const previousStatus = useRef(state?.status)

  // After saving or discarding, the focused button disappears: move focus
  // to "Empezar" (the primary button) so keyboard users keep their place.
  useEffect(() => {
    const status = state?.status
    if (
      previousStatus.current === 'stopped' &&
      status === 'idle' &&
      document.activeElement === document.body
    ) {
      primaryButtonRef.current?.focus()
    }
    previousStatus.current = status
  }, [state?.status])

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg">Cronómetro</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <TimeDisplay seconds={state ? elapsedSeconds : null} />
          {state ? (
            <p className="text-muted-foreground">
              {statusText(state.status, isSaving)}
            </p>
          ) : (
            <Skeleton className="bg-foreground/10 h-5 w-32 motion-reduce:animate-none" />
          )}
        </div>

        {state ? (
          <div className="flex flex-col gap-1">
            {/* One active session: its category is fixed once it starts. */}
            <CategorySelect
              categories={categories}
              value={categoryId}
              onValueChange={selectCategory}
              disabled={state.status !== 'idle'}
            />
            {categories.length === 0 && state.status === 'idle' ? (
              <Link
                href="/categories"
                className="text-primary focus-visible:ring-ring/50 inline-flex min-h-11 w-fit items-center rounded-md text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3"
              >
                Crear categoría
              </Link>
            ) : null}
          </div>
        ) : (
          <CategorySelectSkeleton />
        )}

        {state ? (
          // Unlike the category, the note can change until the session is saved.
          <SessionNoteField
            ref={noteRef}
            value={note}
            error={noteError}
            readOnly={isSaving}
            onChange={setNote}
          />
        ) : (
          <SessionNoteFieldSkeleton />
        )}

        {state ? (
          <div className="flex flex-wrap gap-3">
            {primary ? (
              <Button
                key="primary"
                ref={primaryButtonRef}
                className={BUTTON}
                onClick={primary.onClick}
              >
                <primary.icon aria-hidden="true" />
                {primary.label}
              </Button>
            ) : null}
            {state.status === 'running' || state.status === 'paused' ? (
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
            {state.status === 'stopped' ? (
              <Button
                key="stop"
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
            ) : null}
            {state.status === 'stopped' && !isSaving ? (
              <DiscardSessionDialog
                key="discard"
                onDiscard={discard}
                trigger={
                  <Button variant="ghost" className={BUTTON}>
                    <Trash2 aria-hidden="true" />
                    Descartar
                  </Button>
                }
              />
            ) : null}
          </div>
        ) : (
          <div className="flex gap-3">
            <Skeleton className="bg-foreground/10 h-11 flex-1 rounded-lg motion-reduce:animate-none sm:w-32 sm:flex-none" />
          </div>
        )}

        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
      </CardContent>
    </Card>
  )
}
