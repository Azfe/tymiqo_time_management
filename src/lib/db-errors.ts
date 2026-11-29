export const FALLBACK_ERROR_MESSAGE = 'Algo no ha ido bien. Inténtalo de nuevo.'

const ERROR_MESSAGES = new Map<string, string>([
  ['23505', 'Ya tienes una categoría con ese nombre'],
  ['23503', 'Esa categoría ya no existe'],
  ['42501', 'No tienes permiso para hacer eso'],
  ['user_already_exists', 'Ese email ya está registrado'],
  ['email_exists', 'Ese email ya está registrado'],
  ['invalid_credentials', 'Email o contraseña incorrectos'],
  ['weak_password', 'La contraseña debe tener al menos 8 caracteres'],
])

export function getErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return undefined
  }
  return typeof error.code === 'string' ? error.code : undefined
}

export function getErrorMessage(error: unknown): string {
  const code = getErrorCode(error)
  return (code && ERROR_MESSAGES.get(code)) || FALLBACK_ERROR_MESSAGE
}
