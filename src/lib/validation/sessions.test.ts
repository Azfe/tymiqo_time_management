import { describe, expect, it } from 'vitest'
import { getFieldErrors } from '@/lib/validation/field-errors'
import { SESSION_MODES, saveSessionSchema } from '@/lib/validation/sessions'

const valid = {
  startedAt: '2026-11-30T09:00:00.000Z',
  endedAt: '2026-11-30T09:25:00.000Z',
  durationSeconds: 25 * 60,
  mode: 'free',
  categoryId: null,
}

function fieldErrors(input: unknown) {
  const result = saveSessionSchema.safeParse(input)
  return result.success ? {} : getFieldErrors(result.error)
}

describe('saveSessionSchema', () => {
  it('accepts a valid free session', () => {
    expect(saveSessionSchema.parse(valid)).toEqual(valid)
  })

  it('accepts both modes', () => {
    expect(SESSION_MODES).toEqual(['free', 'pomodoro'])
    for (const mode of SESSION_MODES) {
      expect(saveSessionSchema.safeParse({ ...valid, mode }).success).toBe(true)
    }
  })

  it('accepts a missing, null or uuid category', () => {
    const withoutCategory = {
      startedAt: valid.startedAt,
      endedAt: valid.endedAt,
      durationSeconds: valid.durationSeconds,
      mode: valid.mode,
    }
    expect(saveSessionSchema.safeParse(withoutCategory).success).toBe(true)
    expect(
      saveSessionSchema.safeParse({
        ...valid,
        categoryId: '3f2b8c1e-5d4a-4b6f-9c8e-1a2b3c4d5e6f',
      }).success,
    ).toBe(true)
  })

  it.each(['', 'abc', '3f2b8c1e-5d4a-4b6f-9c8e'])(
    'rejects the category id "%s"',
    (categoryId) => {
      expect(fieldErrors({ ...valid, categoryId }).categoryId).toBe(
        'Esa categoría ya no existe',
      )
    },
  )

  it('accepts exactly 60 s', () => {
    expect(
      saveSessionSchema.safeParse({
        ...valid,
        endedAt: '2026-11-30T09:01:00.000Z',
        durationSeconds: 60,
      }).success,
    ).toBe(true)
  })

  it('rejects 59 s', () => {
    expect(fieldErrors({ ...valid, durationSeconds: 59 }).durationSeconds).toBe(
      'Sesiones de menos de 1 minuto no se guardan',
    )
  })

  it.each([60.5, Number.NaN, '1500'])(
    'rejects the duration %s',
    (durationSeconds) => {
      expect(
        fieldErrors({ ...valid, durationSeconds }).durationSeconds,
      ).toBeDefined()
    },
  )

  it('accepts a duration equal to the wall time', () => {
    expect(
      saveSessionSchema.safeParse({ ...valid, durationSeconds: 25 * 60 })
        .success,
    ).toBe(true)
  })

  it('rejects a duration longer than the wall time', () => {
    expect(
      fieldErrors({ ...valid, durationSeconds: 25 * 60 + 1 }).durationSeconds,
    ).toBe('La duración no puede superar el tiempo transcurrido')
  })

  it('accepts a duration shorter than the wall time (pauses)', () => {
    expect(
      saveSessionSchema.safeParse({ ...valid, durationSeconds: 60 }).success,
    ).toBe(true)
  })

  it.each([
    ['equal to', '2026-11-30T09:00:00.000Z'],
    ['before', '2026-11-30T08:59:59.000Z'],
  ])('rejects an end %s the start', (_name, endedAt) => {
    expect(fieldErrors({ ...valid, endedAt }).endedAt).toBe(
      'El final debe ser posterior al inicio',
    )
  })

  it('accepts ISO instants with an offset', () => {
    expect(
      saveSessionSchema.safeParse({
        ...valid,
        startedAt: '2026-11-30T10:00:00+01:00',
        endedAt: '2026-11-30T10:25:00+01:00',
      }).success,
    ).toBe(true)
  })

  it.each(['', '30/11/2026 09:00', '2026-11-30', 'not a date'])(
    'rejects the start "%s"',
    (startedAt) => {
      expect(fieldErrors({ ...valid, startedAt }).startedAt).toBe(
        'Las horas de la sesión no son válidas',
      )
    },
  )

  it('rejects an unknown mode', () => {
    expect(fieldErrors({ ...valid, mode: 'break' }).mode).toBe(
      'El modo no es válido',
    )
  })

  it('reports every missing field', () => {
    expect(Object.keys(fieldErrors({})).sort()).toEqual([
      'durationSeconds',
      'endedAt',
      'mode',
      'startedAt',
    ])
  })

  it('ignores extra fields such as user_id', () => {
    const result = saveSessionSchema.parse({ ...valid, user_id: 'someone' })
    expect(result).toEqual(valid)
  })
})
