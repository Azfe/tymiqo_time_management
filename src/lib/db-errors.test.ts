import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  FALLBACK_ERROR_MESSAGE,
  getErrorCode,
  getErrorMessage,
  reportUnexpectedError,
} from '@/lib/db-errors'

const RATE_LIMIT_MESSAGE =
  'Demasiados intentos. Espera un momento e inténtalo de nuevo.'

let consoleError: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  consoleError.mockRestore()
})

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
    ['email_address_invalid', 'Introduce un email válido'],
    ['over_email_send_rate_limit', RATE_LIMIT_MESSAGE],
    ['over_request_rate_limit', RATE_LIMIT_MESSAGE],
    ['email_address_not_authorized', RATE_LIMIT_MESSAGE],
    ['signup_disabled', 'El registro no está disponible ahora mismo.'],
  ])('maps %s to its Spanish message without logging', (code, message) => {
    expect(getErrorMessage({ code, message: 'raw text' }, 'test')).toBe(message)
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('falls back for unknown codes without leaking the raw message', () => {
    const message = getErrorMessage(
      { code: 'unexpected_failure', message: 'Something broke' },
      'test',
    )
    expect(message).toBe(FALLBACK_ERROR_MESSAGE)
  })

  it('falls back for values that are not error objects', () => {
    expect(getErrorMessage(new Error('Network down'), 'test')).toBe(
      FALLBACK_ERROR_MESSAGE,
    )
    expect(getErrorMessage(null, 'test')).toBe(FALLBACK_ERROR_MESSAGE)
    expect(getErrorMessage({ code: '' }, 'test')).toBe(FALLBACK_ERROR_MESSAGE)
  })

  it('does not match inherited object keys', () => {
    expect(getErrorMessage({ code: 'toString' }, 'test')).toBe(
      FALLBACK_ERROR_MESSAGE,
    )
  })

  it('reports unmapped errors on the server with code, status and message', () => {
    getErrorMessage(
      { code: 'email_not_confirmed', status: 400, message: 'Not confirmed' },
      'signUp',
    )
    expect(consoleError).toHaveBeenCalledOnce()
    expect(consoleError).toHaveBeenCalledWith('[signUp] Unexpected error', {
      code: 'email_not_confirmed',
      status: 400,
      message: 'Not confirmed',
    })
  })
})

describe('reportUnexpectedError', () => {
  it('logs only code, status and message, never other error data', () => {
    const email = 'person@example.com'
    const password = 'super-secret-password'
    reportUnexpectedError('signUp', {
      code: 'unexpected_failure',
      status: 500,
      message: 'Internal error',
      email,
      password,
      input: { email, password },
    })
    expect(consoleError).toHaveBeenCalledOnce()
    const logged = JSON.stringify(consoleError.mock.calls[0])
    expect(logged).not.toContain(email)
    expect(logged).not.toContain(password)
    expect(consoleError).toHaveBeenCalledWith('[signUp] Unexpected error', {
      code: 'unexpected_failure',
      status: 500,
      message: 'Internal error',
    })
  })

  it('handles values that are not error objects', () => {
    reportUnexpectedError('signUp', null)
    expect(consoleError).toHaveBeenCalledWith('[signUp] Unexpected error', {
      code: undefined,
      status: undefined,
      message: undefined,
    })
  })
})
