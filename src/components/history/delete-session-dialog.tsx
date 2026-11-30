'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { deleteSession } from '@/actions/sessions'
import { SESSION_LIST_SUMMARY_ID } from '@/components/history/session-list-summary-id'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

function getSummary(): HTMLElement | null {
  return document.getElementById(SESSION_LIST_SUMMARY_ID)
}

type DeleteSessionDialogProps = {
  sessionId: string
  /** "de hoy", "del lunes, 24 de noviembre"… */
  dayPhrase: string
  startTime: string
  duration: string
  /** Set when this is the only session on a page after the first one. */
  previousPageHref: string | null
}

export function DeleteSessionDialog({
  sessionId,
  dayPhrase,
  startTime,
  duration,
  previousPageHref,
}: DeleteSessionDialogProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const deletedRef = useRef(false)

  function onDelete() {
    startTransition(async () => {
      const result = await deleteSession(sessionId)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      deletedRef.current = true
      toast.success('Sesión borrada')
      setOpen(false)
      // The row (and this dialog) may already be gone: move focus to the
      // list summary instead of leaving it on the document body.
      requestAnimationFrame(() => getSummary()?.focus())
      if (previousPageHref) router.replace(previousPageHref)
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            aria-label={`Borrar sesión ${dayPhrase} a las ${startTime}`}
            className="text-destructive hover:text-destructive size-11 shrink-0"
          >
            <Trash2 aria-hidden="true" className="size-5" />
          </Button>
        }
      />
      <AlertDialogContent
        finalFocus={() => (deletedRef.current ? getSummary() : true)}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>¿Borrar esta sesión?</AlertDialogTitle>
          <AlertDialogDescription>
            Sesión {dayPhrase} a las {startTime} ({duration}). Dejará de contar
            en tus totales.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11">Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={onDelete}
            className="h-11 px-4"
          >
            {isPending ? 'Borrando…' : 'Borrar'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
