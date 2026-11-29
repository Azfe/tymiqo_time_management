export const FALLBACK_ERROR_MESSAGE = 'Algo no ha ido bien. Inténtalo de nuevo.'

const RATE_LIMIT_MESSAGE =
  'Demasiados intentos. Espera un momento e inténtalo de nuevo.'

const ERROR_MESSAGES = new Map<string, string>([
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
])

export function getErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return undefined
  }
  return typeof error.code === 'string' ? error.code : undefined
}

function readProperty(error: unknown, key: string): unknown {
  if (typeof error !== 'object' || error === null || !(key in error)) {
    return undefined
  }
  return (error as Record<string, unknown>)[key]
}

/**
 * Logs an unexpected Supabase / Postgres error on the server.
 * Only the error's code, status and message are logged, never the input
 * that caused it (emails, passwords, notes…).
 */
export function reportUnexpectedError(context: string, error: unknown): void {
  // console.error is intentional: this only runs on the server (Server Actions
  // and data reads), so it ends
  // up in the server (Vercel) logs, the only place where unmapped errors are
  // visible. Users only ever see the Spanish fallback message.
  console.error(`[${context}] Unexpected error`, {
    code: getErrorCode(error),
    status: readProperty(error, 'status'),
    message: readProperty(error, 'message'),
  })
}

/**
 * Maps an error to a Spanish message for the user. Errors without a mapping
 * fall back to a generic message and are reported on the server.
 * Server-side only (Server Actions).
 */
export function getErrorMessage(error: unknown, context: string): string {
  const code = getErrorCode(error)
  const message = code ? ERROR_MESSAGES.get(code) : undefined
  if (message) return message
  reportUnexpectedError(context, error)
  return FALLBACK_ERROR_MESSAGE
}
