'use client'

import { useTransition } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { signIn } from '@/actions/auth'
import { FormField } from '@/components/forms/form-field'
import { PasswordInput } from '@/components/forms/password-input'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  signInSchema,
  type SignInData,
  type SignInInput,
} from '@/lib/validation/auth'

const FIELDS = ['email', 'password'] as const

export function SignInForm() {
  const [isPending, startTransition] = useTransition()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SignInInput, unknown, SignInData>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  })

  function onSubmit(data: SignInData) {
    startTransition(async () => {
      const result = await signIn(data)
      // On success, the action redirects and there is no result to show.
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
        error={errors.password?.message}
      >
        {(control) => (
          <PasswordInput
            {...control}
            {...register('password')}
            autoComplete="current-password"
          />
        )}
      </FormField>

      <Button
        type="submit"
        size="lg"
        disabled={isPending}
        className="h-11 w-full text-base"
      >
        {isPending ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  )
}
