import { describe, expect, it } from 'vitest'
import { getBlockEndMessage } from '@/lib/notices/block-end-message'

const ENDED_AT = Date.UTC(2026, 10, 30, 9, 25, 0)

describe('getBlockEndMessage', () => {
  it('announces a short break after a focus block', () => {
    expect(
      getBlockEndMessage({
        phase: 'focus',
        endedAt: ENDED_AT,
        nextBreak: { phase: 'shortBreak', minutes: 5 },
      }),
    ).toEqual({
      title: 'Fin del foco',
      body: 'Empieza tu descanso corto de 5 min',
    })
  })

  it('announces a long break after a focus block', () => {
    expect(
      getBlockEndMessage({
        phase: 'focus',
        endedAt: ENDED_AT,
        nextBreak: { phase: 'longBreak', minutes: 15 },
      }),
    ).toEqual({
      title: 'Fin del foco',
      body: 'Empieza tu descanso largo de 15 min',
    })
  })

  it.each(['shortBreak', 'longBreak'] as const)(
    'invites to the next focus when a %s ends',
    (phase) => {
      expect(
        getBlockEndMessage({ phase, endedAt: ENDED_AT, nextBreak: null }),
      ).toEqual({
        title: 'Fin del descanso',
        body: 'Cuando quieras, empieza el siguiente foco',
      })
    },
  )
})
