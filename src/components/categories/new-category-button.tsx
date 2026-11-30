'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { CategoryFormDialog } from '@/components/categories/category-form-dialog'
import { Button } from '@/components/ui/button'

export function NewCategoryButton() {
  const [open, setOpen] = useState(false)

  return (
    <CategoryFormDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button className="h-11 gap-2 px-4">
          <Plus aria-hidden="true" />
          Nueva categoría
        </Button>
      }
    />
  )
}
