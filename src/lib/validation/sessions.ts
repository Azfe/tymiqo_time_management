import { z } from 'zod'
import { MIN_SESSION_SECONDS } from '@/lib/time/session'

export const SESSION_MODES = ['free', 'pomodoro'] as const

export type SessionMode = (typeof SESSION_MODES)[number]

/** Spanish label of each session mode (history list). */
export const SESSION_MODE_LABELS: Record<SessionMode, string> = {
  free: 'Cronómetro',
  pomodoro: 'Pomodoro',
}

/**
 * Narrows the `mode` column (typed as `string` in the generated types) to a
 * known mode. The database check only allows these two values; anything else
 * is treated as the free stopwatch.
 */
export function toSessionMode(mode: string): SessionMode {
  return mode === 'pomodoro' ? 'pomodoro' : 'free'
}

/** Id of a session to delete. */
export const sessionIdSchema = z.uuid({
  error: 'No hemos encontrado ese elemento',
})

const INVALID_TIMES_MESSAGE = 'Las horas de la sesión no son válidas'

export const SESSION_NOTE_MAX_LENGTH = 280

/**
 * Optional note of a session (RF-08), shared by the stopwatch note field and
 * `saveSession`. It is trimmed and an empty note becomes `null`. The database
 * has the same limit (`char_length(note) <= 280`).
 */
export const sessionNoteSchema = z
  .string({ error: 'La nota no es válida' })
  .trim()
  .max(SESSION_NOTE_MAX_LENGTH, { error: 'Máximo 280 caracteres' })
  .transform((note) => note || null)

export const saveSessionSchema = z
  .object({
    /**
     * Optional client-generated id (Pomodoro focus blocks). Saving the same
     * id twice is idempotent: the second save returns the stored session.
     */
    id: z.uuid({ error: 'No hemos podido guardar esta sesión' }).optional(),
    startedAt: z.iso.datetime({ offset: true, error: INVALID_TIMES_MESSAGE }),
    endedAt: z.iso.datetime({ offset: true, error: INVALID_TIMES_MESSAGE }),
    durationSeconds: z
      .number({ error: 'La duración no es válida' })
      .int({ error: 'La duración no es válida' })
      .min(MIN_SESSION_SECONDS, {
        error: 'Sesiones de menos de 1 minuto no se guardan',
      }),
    mode: z.enum(SESSION_MODES, { error: 'El modo no es válido' }),
    categoryId: z
      .uuid({ error: 'Esa categoría ya no existe' })
      .nullable()
      .optional(),
    note: sessionNoteSchema.nullish().transform((note) => note ?? null),
  })
  .superRefine(({ startedAt, endedAt, durationSeconds }, ctx) => {
    const wallMs = Date.parse(endedAt) - Date.parse(startedAt)
    if (!(wallMs > 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['endedAt'],
        message: 'El final debe ser posterior al inicio',
      })
      return
    }
    // Same rule as the database check: active time <= wall time.
    if (durationSeconds * 1000 > wallMs) {
      ctx.addIssue({
        code: 'custom',
        path: ['durationSeconds'],
        message: 'La duración no puede superar el tiempo transcurrido',
      })
    }
  })

export type SaveSessionInput = z.input<typeof saveSessionSchema>
export type SaveSessionData = z.output<typeof saveSessionSchema>
