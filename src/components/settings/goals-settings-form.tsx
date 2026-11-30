'use client'

import { useTransition } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { updateGoals } from '@/actions/settings'
import { FormField } from '@/components/forms/form-field'
import { GOAL_FIELDS } from '@/components/settings/goal-fields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Goals } from '@/lib/data/settings'
import {
  GOAL_LIMITS,
  GOAL_STEP_HOURS,
  goalMinutesToHours,
  goalsSchema,
  type GoalsData,
  type GoalsInput,
} from '@/lib/validation/settings'

/** Form values: the goals in hours as text, empty when there is no goal. */
function toFormValues(goals: Goals) {
  const asText = (minutes: number | null) => {
    const hours = goalMinutesToHours(minutes)
    return hours === null ? '' : String(hours)
  }
  return {
    dailyGoalHours: asText(goals.dailyGoalMinutes),
    weeklyGoalHours: asText(goals.weeklyGoalMinutes),
  }
}

type GoalsSettingsFormProps = {
  goals: Goals
}

export function GoalsSettingsForm({ goals }: GoalsSettingsFormProps) {
  const [isPending, startTransition] = useTransition()
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<GoalsInput, unknown, GoalsData>({
    resolver: zodResolver(goalsSchema),
    defaultValues: toFormValues(goals),
  })

  function onSubmit(data: GoalsData) {
    startTransition(async () => {
      const result = await updateGoals(data)

      if (result.ok) {
        reset(toFormValues(result.data))
        toast.success('Objetivos guardados')
        return
      }

      const fieldErrors = result.fieldErrors ?? {}
      const invalidFields = GOAL_FIELDS.filter(({ name }) => fieldErrors[name])
      invalidFields.forEach(({ name }, index) =>
        setError(
          name,
          { message: fieldErrors[name] },
          { shouldFocus: index === 0 },
        ),
      )
      if (invalidFields.length === 0) toast.error(result.error)
    })
  }

  return (
    <form
      noValidate
      aria-labelledby="goals-settings-title"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {GOAL_FIELDS.map(({ name, label }) => (
          <FormField
            key={name}
            id={`goals-${name}`}
            label={label}
            hint="Déjalo vacío si no quieres objetivo."
            error={errors[name]?.message}
          >
            {(fieldControl) => (
              <Input
                {...fieldControl}
                {...register(name)}
                type="number"
                inputMode="decimal"
                min={GOAL_STEP_HOURS}
                max={GOAL_LIMITS[name]}
                step={GOAL_STEP_HOURS}
                className="h-11"
              />
            )}
          </FormField>
        ))}
      </div>

      <p className="text-muted-foreground text-sm">
        Usa horas enteras o medias horas, por ejemplo 1,5.
      </p>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="submit" disabled={isPending} className="h-11 px-4">
          {isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}
