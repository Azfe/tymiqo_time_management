'use client'

import { useTransition } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { createCategory, updateCategory } from '@/actions/categories'
import { ColorPicker } from '@/components/categories/color-picker'
import { FormField } from '@/components/forms/form-field'
import { Button } from '@/components/ui/button'
import { DialogClose, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import type { Category } from '@/lib/data/categories'
import {
  CATEGORY_NAME_MAX_LENGTH,
  DEFAULT_CATEGORY_COLOR,
  categorySchema,
  type CategoryData,
  type CategoryInput,
} from '@/lib/validation/categories'

const FIELDS = ['name', 'color'] as const

type CategoryFormProps = {
  /** The category to edit; without it the form creates a new one. */
  category?: Category
  onSuccess: () => void
}

export function CategoryForm({ category, onSuccess }: CategoryFormProps) {
  const [isPending, startTransition] = useTransition()
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CategoryInput, unknown, CategoryData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? '',
      color: category?.color.toUpperCase() ?? DEFAULT_CATEGORY_COLOR,
    },
  })

  function onSubmit(data: CategoryData) {
    startTransition(async () => {
      const result = category
        ? await updateCategory(category.id, data)
        : await createCategory(data)

      if (result.ok) {
        toast.success(category ? 'Categoría guardada' : 'Categoría creada')
        onSuccess()
        return
      }

      const fieldErrors = result.fieldErrors ?? {}
      const invalidFields = FIELDS.filter((field) => fieldErrors[field])
      invalidFields.forEach((field, index) =>
        setError(
          field,
          { message: fieldErrors[field] },
          { shouldFocus: index === 0 },
        ),
      )
      if (invalidFields.length === 0) toast.error(result.error)
    })
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-5"
    >
      <FormField id="category-name" label="Nombre" error={errors.name?.message}>
        {(fieldControl) => (
          <Input
            {...fieldControl}
            {...register('name')}
            autoComplete="off"
            maxLength={CATEGORY_NAME_MAX_LENGTH}
            className="h-11"
          />
        )}
      </FormField>

      <Controller
        control={control}
        name="color"
        render={({ field }) => (
          <ColorPicker
            id="category-color"
            label="Color"
            name={field.name}
            value={field.value}
            error={errors.color?.message}
            inputRef={field.ref}
            onChange={field.onChange}
            onBlur={field.onBlur}
          />
        )}
      />

      <DialogFooter>
        <DialogClose
          render={<Button type="button" variant="outline" className="h-11" />}
        >
          Cancelar
        </DialogClose>
        <Button type="submit" disabled={isPending} className="h-11 px-4">
          {isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </DialogFooter>
    </form>
  )
}
