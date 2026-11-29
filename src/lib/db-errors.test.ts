import { describe, expect, it } from 'vitest'
import {
  FALLBACK_ERROR_MESSAGE,
  getErrorCode,
  getErrorMessage,
} from '@/lib/db-errors'

describe('getErrorCode', () => {
  it('reads a string code from an error object', () => {
    expect(getErrorCode({ code: '23505', message: 'duplicate key' })).toBe(
      '23505',
    )
  })

  it('returns undefined when there is no usable code', () => {
    expect(getErrorCode(null)).toBeUndefined()
    expect(getErrorCode(undefined)).toBeUndefined()
    expect(getErrorCode('23505')).toBeUndefined()
    expect(getErrorCode(new Error('boom'))).toBeUndefined()
    expect(getErrorCode({ code: 422 })).toBeUndefined()
  })
})

describe('getErrorMessage', () => {
  it.each([
    ['23505', 'Ya tienes una categoría con ese nombre'],
    ['23503', 'Esa categoría ya no existe'],
    ['42501', 'No tienes permiso para hacer eso'],
    ['user_already_exists', 'Ese email ya está registrado'],
    ['email_exists', 'Ese email ya está registrado'],
    ['invalid_credentials', 'Email o contraseña incorrectos'],
    ['weak_password', 'La contraseña debe tener al menos 8 caracteres'],
  ])('maps %s to its Spanish message', (code, message) => {
    expect(getErrorMessage({ code, message: 'raw text' })).toBe(message)
  })

  it('falls back for unknown codes without leaking the raw message', () => {
    const message = getErrorMessage({
      code: 'over_request_rate_limit',
      message: 'Request rate limit reached',
    })
    expect(message).toBe(FALLBACK_ERROR_MESSAGE)
  })

  it('falls back for values that are not error objects', () => {
    expect(getErrorMessage(new Error('Network down'))).toBe(
      FALLBACK_ERROR_MESSAGE,
    )
    expect(getErrorMessage(null)).toBe(FALLBACK_ERROR_MESSAGE)
    expect(getErrorMessage({ code: '' })).toBe(FALLBACK_ERROR_MESSAGE)
  })

  it('does not match inherited object keys', () => {
    expect(getErrorMessage({ code: 'toString' })).toBe(FALLBACK_ERROR_MESSAGE)
  })
})
