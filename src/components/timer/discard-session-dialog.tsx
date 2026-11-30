'use client'

import { useState, type ReactElement } from 'react'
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

type DiscardSessionDialogProps = {
  trigger: ReactElement
  onDiscard: () => void
}

export function DiscardSessionDialog({
  trigger,
  onDiscard,
}: DiscardSessionDialogProps) {
  const [open, setOpen] = useState(false)

  function onConfirm() {
    setOpen(false)
    onDiscard()
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Descartar esta sesión?</AlertDialogTitle>
          <AlertDialogDescription>
            Este tiempo no se guardará en tu historial.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11">Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={onConfirm}
            className="h-11 px-4"
          >
            Descartar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
