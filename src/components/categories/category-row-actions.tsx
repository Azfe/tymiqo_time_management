'use client'

import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { CategoryFormDialog } from '@/components/categories/category-form-dialog'
import { DeleteCategoryDialog } from '@/components/categories/delete-category-dialog'
import { Button } from '@/components/ui/button'
import type { Category } from '@/lib/data/categories'

export function CategoryRowActions({ category }: { category: Category }) {
  const [editOpen, setEditOpen] = useState(false)

  return (
    <div className="flex shrink-0 items-center gap-1">
      <CategoryFormDialog
        category={category}
        open={editOpen}
        onOpenChange={setEditOpen}
        trigger={
          <Button
            variant="ghost"
            aria-label={`Editar ${category.name}`}
            className="size-11"
          >
            <Pencil aria-hidden="true" className="size-5" />
          </Button>
        }
      />
      <DeleteCategoryDialog
        category={category}
        trigger={
          <Button
            variant="ghost"
            aria-label={`Borrar ${category.name}`}
            className="text-destructive hover:text-destructive size-11"
          >
            <Trash2 aria-hidden="true" className="size-5" />
          </Button>
        }
      />
    </div>
  )
}
