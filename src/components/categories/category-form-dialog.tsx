'use client'

import type { ReactElement } from 'react'
import { CategoryForm } from '@/components/categories/category-form'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { Category } from '@/lib/data/categories'

type CategoryFormDialogProps = {
  /** The category to edit; without it the dialog creates a new one. */
  category?: Category
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger: ReactElement
}

export function CategoryFormDialog({
  category,
  open,
  onOpenChange,
  trigger,
}: CategoryFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>
            {category ? 'Editar categoría' : 'Nueva categoría'}
          </DialogTitle>
          <DialogDescription>
            Elige un nombre y un color para reconocerla.
          </DialogDescription>
        </DialogHeader>
        {/* The popup unmounts when closed, so the form starts fresh each time. */}
        <CategoryForm
          category={category}
          onSuccess={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
