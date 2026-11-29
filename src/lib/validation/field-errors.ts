import type { z } from 'zod'

export function getFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {}
  for (const issue of error.issues) {
    const field = issue.path.join('.')
    if (field && !(field in fieldErrors)) fieldErrors[field] = issue.message
  }
  return fieldErrors
}
