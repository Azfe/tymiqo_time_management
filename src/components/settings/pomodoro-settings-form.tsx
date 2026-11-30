'use client'

import { useTransition } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { updatePomodoroSettings } from '@/actions/settings'
import { FormField } from '@/components/forms/form-field'
import { POMODORO_FIELDS } from '@/components/settings/pomodoro-fields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { PomodoroSettings } from '@/lib/data/settings'
import {
  POMODORO_DEFAULTS,
  POMODORO_LIMITS,
  pomodoroSettingsSchema,
  type PomodoroSettingsData,
  type PomodoroSettingsInput,
} from '@/lib/validation/settings'

type PomodoroSettingsFormProps = {
  settings: PomodoroSettings
}

export function PomodoroSettingsForm({ settings }: PomodoroSettingsFormProps) {
  const [isPending, startTransition] = useTransition()
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<PomodoroSettingsInput, unknown, PomodoroSettingsData>({
    resolver: zodResolver(pomodoroSettingsSchema),
    defaultValues: settings,
  })

  function onSubmit(data: PomodoroSettingsData) {
    startTransition(async () => {
      const result = await updatePomodoroSettings(data)

      if (result.ok) {
        reset(result.data)
        toast.success('Ajustes guardados')
        return
      }

      const fieldErrors = result.fieldErrors ?? {}
      const invalidFields = POMODORO_FIELDS.filter(
        ({ name }) => fieldErrors[name],
      )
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

  /** Fills the form with the defaults; saving them is still up to the user. */
  function restoreDefaults() {
    reset({ ...POMODORO_DEFAULTS }, { keepDefaultValues: true })
  }

  return (
    <form
      noValidate
      aria-labelledby="pomodoro-settings-title"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {POMODORO_FIELDS.map(({ name, label }) => (
          <FormField
            key={name}
            id={`pomodoro-${name}`}
            label={label}
            error={errors[name]?.message}
          >
            {(fieldControl) => (
              <Input
                {...fieldControl}
                {...register(name, { valueAsNumber: true })}
                type="number"
                inputMode="numeric"
                min={POMODORO_LIMITS[name].min}
                max={POMODORO_LIMITS[name].max}
                step={1}
                className="h-11"
              />
            )}
          </FormField>
        ))}
      </div>

      <p className="text-muted-foreground text-sm">
        Los cambios se aplican a partir del siguiente bloque.
      </p>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          className="h-11 px-4"
          onClick={restoreDefaults}
          disabled={isPending}
        >
          Restablecer valores por defecto
        </Button>
        <Button type="submit" disabled={isPending} className="h-11 px-4">
          {isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}
