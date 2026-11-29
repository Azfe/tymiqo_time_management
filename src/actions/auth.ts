'use server'

import { redirect } from 'next/navigation'
import { fail, type ActionResult } from '@/actions/result'
import {
  getErrorCode,
  getErrorMessage,
  reportUnexpectedError,
} from '@/lib/db-errors'
import { createClient } from '@/lib/supabase/server'
import { signUpSchema, type SignUpInput } from '@/lib/validation/auth'
import { getFieldErrors } from '@/lib/validation/field-errors'

const FIELD_BY_AUTH_ERROR: Record<string, keyof SignUpInput> = {
  user_already_exists: 'email',
  email_exists: 'email',
  weak_password: 'password',
  email_address_invalid: 'email',
}

export async function signUp(input: SignUpInput): Promise<ActionResult<never>> {
  const parsed = signUpSchema.safeParse(input)
  if (!parsed.success) {
    return fail('Revisa los datos del formulario', getFieldErrors(parsed.error))
  }

  const { email, password, timezone } = parsed.data
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({ email, password })

  if (error) {
    const message = getErrorMessage(error, 'signUp')
    const code = getErrorCode(error)
    const field =
      code && Object.hasOwn(FIELD_BY_AUTH_ERROR, code)
        ? FIELD_BY_AUTH_ERROR[code]
        : undefined
    return field ? fail(message, { [field]: message }) : fail(message)
  }

  if (timezone && data.user) {
    // On failure, the default time zone is kept (ADR-0013).
    const { error: timezoneError } = await supabase
      .from('user_settings')
      .update({ timezone })
      .eq('user_id', data.user.id)
    if (timezoneError) reportUnexpectedError('signUp:timezone', timezoneError)
  }

  redirect('/dashboard')
}
