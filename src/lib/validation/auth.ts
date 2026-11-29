import { z } from 'zod'

let supportedTimeZones: Set<string> | undefined

export function isSupportedTimeZone(value: string): boolean {
  supportedTimeZones ??= new Set([...Intl.supportedValuesOf('timeZone'), 'UTC'])
  return supportedTimeZones.has(value)
}

const emailSchema = z
  .string({ error: 'Introduce tu email' })
  .trim()
  .min(1, { error: 'Introduce tu email' })
  .pipe(z.email({ error: 'Introduce un email válido' }))

export const signUpSchema = z.object({
  email: emailSchema,
  password: z
    .string({ error: 'Introduce una contraseña' })
    .min(1, { error: 'Introduce una contraseña' })
    .min(8, { error: 'La contraseña debe tener al menos 8 caracteres' })
    .max(72, { error: 'La contraseña puede tener como máximo 72 caracteres' }),
  timezone: z.string().refine(isSupportedTimeZone).optional().catch(undefined),
})

export type SignUpInput = z.input<typeof signUpSchema>
export type SignUpData = z.output<typeof signUpSchema>

/** Login does not enforce the sign-up length rules: any non-empty password is sent. */
export const signInSchema = z.object({
  email: emailSchema,
  password: z
    .string({ error: 'Introduce tu contraseña' })
    .min(1, { error: 'Introduce tu contraseña' }),
})

export type SignInInput = z.input<typeof signInSchema>
export type SignInData = z.output<typeof signInSchema>
