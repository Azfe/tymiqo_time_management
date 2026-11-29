'use client'

import { useState, useTransition } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { signUp } from '@/actions/auth'
import { FormField } from '@/components/forms/form-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  signUpSchema,
  type SignUpData,
  type SignUpInput,
} from '@/lib/validation/auth'

const FIELDS = ['email', 'password'] as const

export function SignUpForm() {
  const [isPending, startTransition] = useTransition()
  const [showPassword, setShowPassword] = useState(false)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SignUpInput, unknown, SignUpData>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: '', password: '' },
  })

  function onSubmit({ email, password }: SignUpData) {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone

    startTransition(async () => {
      const result = await signUp({ email, password, timezone })
      // Si todo va bien, la acción redirige y no hay resultado que mostrar.
      if (result?.ok !== false) return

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
      <FormField id="email" label="Email" error={errors.email?.message}>
        {(control) => (
          <Input
            {...control}
            {...register('email')}
            type="email"
            autoComplete="email"
            inputMode="email"
            className="h-11"
          />
        )}
      </FormField>

      <FormField
        id="password"
        label="Contraseña"
        hint="Mínimo 8 caracteres."
        error={errors.password?.message}
      >
        {(control) => (
          <div className="relative">
            <Input
              {...control}
              {...register('password')}
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="h-11 pr-12"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={
                showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
              }
              aria-controls={control.id}
              onClick={() => setShowPassword((value) => !value)}
              className="text-muted-foreground absolute top-0 right-0 size-11"
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" />
              ) : (
                <Eye aria-hidden="true" />
              )}
            </Button>
          </div>
        )}
      </FormField>

      <Button
        type="submit"
        size="lg"
        disabled={isPending}
        className="h-11 w-full text-base"
      >
        {isPending ? 'Creando cuenta…' : 'Crear cuenta'}
      </Button>
    </form>
  )
}
