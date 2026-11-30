'use client'

import { useState, useTransition, type ReactElement } from 'react'
import { toast } from 'sonner'
import { deleteCategory } from '@/actions/categories'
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
import type { Category } from '@/lib/data/categories'

type DeleteCategoryDialogProps = {
  category: Category
  trigger: ReactElement
}

export function DeleteCategoryDialog({
  category,
  trigger,
}: DeleteCategoryDialogProps) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  function onDelete() {
    startTransition(async () => {
      const result = await deleteCategory(category.id)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success('Categoría borrada')
      setOpen(false)
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">
            ¿Borrar la categoría «{category.name}»?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Las sesiones de esta categoría quedarán como «Sin categoría».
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
