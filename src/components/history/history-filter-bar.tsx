'use client'

import { useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { FormField } from '@/components/forms/form-field'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { NO_CATEGORY_LABEL } from '@/lib/categories'
import type { Category } from '@/lib/data/categories'
import { getHistoryHref } from '@/lib/pagination'
import { cn } from '@/lib/utils'
import {
  historyFiltersSchema,
  NO_CATEGORY_FILTER,
  type HistoryFiltersData,
  type HistoryFiltersInput,
} from '@/lib/validation/history'

type HistoryFilterBarProps = {
  categories: Category[]
  /** Values read from the URL. */
  values: HistoryFiltersInput
  /** Server-side error of the date range (reversed dates in the URL). */
  rangeError: string | null
  /** Whether any filter is applied, to offer "Quitar filtros". */
  isFiltered: boolean
}

/**
 * Filter bar of the history (RF-15). It is a GET form on `/history`, so it
 * also works before JavaScript loads; once hydrated it validates with the
 * shared schema and navigates client-side to a clean URL (page 1).
 */
export function HistoryFilterBar({
  categories,
  values,
  rangeError,
  isFiltered,
}: HistoryFilterBarProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<HistoryFiltersInput, unknown, HistoryFiltersData>({
    resolver: zodResolver(historyFiltersSchema),
    defaultValues: values,
  })

  function onSubmit(filters: HistoryFiltersData) {
    startTransition(() => {
      router.push(getHistoryHref(1, filters))
    })
  }

  // The URL error stays until the dates are changed.
  const toError = errors.to?.message ?? ((!isDirty && rangeError) || undefined)

  return (
    <form
      action="/history"
      method="get"
      noValidate
      aria-label="Filtrar sesiones"
      onSubmit={handleSubmit(onSubmit)}
      className="bg-card grid gap-4 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_auto] lg:items-start"
    >
      <FormField id="history-from" label="Desde" error={errors.from?.message}>
        {(fieldControl) => (
          <Input
            {...fieldControl}
            {...register('from')}
            type="date"
            className="h-11"
          />
        )}
      </FormField>
      <FormField id="history-to" label="Hasta" error={toError}>
        {(fieldControl) => (
          <Input
            {...fieldControl}
            {...register('to')}
            type="date"
            className="h-11"
          />
        )}
      </FormField>
      <FormField
        id="history-category"
        label="Categoría"
        error={errors.category?.message}
        className="sm:col-span-2 lg:col-span-1"
      >
        {(fieldControl) => (
          <NativeSelect
            {...fieldControl}
            {...register('category')}
            className="w-full [&_select]:h-11 [&_select]:text-base sm:[&_select]:text-sm"
          >
            <NativeSelectOption value="">
              Todas las categorías
            </NativeSelectOption>
            <NativeSelectOption value={NO_CATEGORY_FILTER}>
              {NO_CATEGORY_LABEL}
            </NativeSelectOption>
            {categories.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </FormField>
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:justify-end lg:col-span-1 lg:mt-6">
        {isFiltered ? (
          <Link
            href="/history"
            className={cn(buttonVariants({ variant: 'outline' }), 'h-11 px-4')}
          >
            Quitar filtros
          </Link>
        ) : null}
        <Button type="submit" disabled={isPending} className="h-11 px-5">
          {isPending ? 'Filtrando…' : 'Filtrar'}
        </Button>
      </div>
    </form>
  )
}
