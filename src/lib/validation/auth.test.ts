import { describe, expect, it } from 'vitest'
import { isSupportedTimeZone, signUpSchema } from '@/lib/validation/auth'
import { getFieldErrors } from '@/lib/validation/field-errors'

const valid = { email: 'ana@example.com', password: '12345678' }

function fieldErrors(input: unknown) {
  const result = signUpSchema.safeParse(input)
  return result.success ? {} : getFieldErrors(result.error)
}

function firstMessage(input: unknown, field: string) {
  return fieldErrors(input)[field]
}

describe('signUpSchema', () => {
  it('accepts a valid email and an 8-character password', () => {
    const result = signUpSchema.safeParse(valid)
    expect(result.success).toBe(true)
  })

  it('trims the email', () => {
    const result = signUpSchema.parse({ ...valid, email: '  ana@example.com ' })
    expect(result.email).toBe('ana@example.com')
  })

  it.each(['ana', 'ana@', '@example.com', 'ana example.com', 'ana@example'])(
    'rejects the invalid email %s',
    (email) => {
      expect(firstMessage({ ...valid, email }, 'email')).toBe(
        'Introduce un email válido',
      )
    },
  )

  it('asks for the email when it is empty or only spaces', () => {
    expect(firstMessage({ ...valid, email: '' }, 'email')).toBe(
      'Introduce tu email',
    )
    expect(firstMessage({ ...valid, email: '   ' }, 'email')).toBe(
      'Introduce tu email',
    )
  })

  it('asks for the password when it is empty', () => {
    expect(firstMessage({ ...valid, password: '' }, 'password')).toBe(
      'Introduce una contraseña',
    )
  })

  it('reports required messages when fields are missing', () => {
    expect(fieldErrors({})).toEqual({
      email: 'Introduce tu email',
      password: 'Introduce una contraseña',
    })
  })

  it('rejects a 7-character password', () => {
    expect(firstMessage({ ...valid, password: '1234567' }, 'password')).toBe(
      'La contraseña debe tener al menos 8 caracteres',
    )
  })

  it('does not trim the password', () => {
    expect(firstMessage({ ...valid, password: ' 123456 ' }, 'password')).toBe(
      undefined,
    )
    expect(firstMessage({ ...valid, password: '   1234' }, 'password')).toBe(
      'La contraseña debe tener al menos 8 caracteres',
    )
  })

  it('accepts 72 characters and rejects 73', () => {
    expect(
      signUpSchema.safeParse({ ...valid, password: 'a'.repeat(72) }).success,
    ).toBe(true)
    expect(
      firstMessage({ ...valid, password: 'a'.repeat(73) }, 'password'),
    ).toBe('La contraseña puede tener como máximo 72 caracteres')
  })

  it('keeps a valid time zone', () => {
    const result = signUpSchema.parse({ ...valid, timezone: 'America/Bogota' })
    expect(result.timezone).toBe('America/Bogota')
  })

  it.each(['Mars/Olympus', '', 'europe/madrid', 42, null])(
    'turns the invalid time zone %s into undefined without failing',
    (timezone) => {
      const result = signUpSchema.safeParse({ ...valid, timezone })
      expect(result.success).toBe(true)
      expect(result.data?.timezone).toBeUndefined()
    },
  )

  it('keeps UTC, which browsers report but Intl does not always list', () => {
    const result = signUpSchema.parse({ ...valid, timezone: 'UTC' })
    expect(result.timezone).toBe('UTC')
  })

  it('leaves the time zone undefined when it is missing', () => {
    const result = signUpSchema.parse(valid)
    expect(result.timezone).toBeUndefined()
  })

  it('still reports field errors when the time zone is invalid', () => {
    expect(
      fieldErrors({ email: 'ana', password: '123', timezone: 'Nowhere/City' }),
    ).toEqual({
      email: 'Introduce un email válido',
      password: 'La contraseña debe tener al menos 8 caracteres',
    })
  })
})

describe('isSupportedTimeZone', () => {
  it('recognises IANA time zones', () => {
    expect(isSupportedTimeZone('Europe/Madrid')).toBe(true)
    expect(isSupportedTimeZone('Asia/Tokyo')).toBe(true)
    expect(isSupportedTimeZone('UTC')).toBe(true)
  })

  it('rejects unknown names', () => {
    expect(isSupportedTimeZone('Europe/Atlantis')).toBe(false)
  })
})
