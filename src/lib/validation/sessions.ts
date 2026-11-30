import { z } from 'zod'
import { MIN_SESSION_SECONDS } from '@/lib/time/session'

export const SESSION_MODES = ['free', 'pomodoro'] as const

export type SessionMode = (typeof SESSION_MODES)[number]

const INVALID_TIMES_MESSAGE = 'Las horas de la sesión no son válidas'

export const saveSessionSchema = z
  .object({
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
