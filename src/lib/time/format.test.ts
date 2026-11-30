import { describe, expect, it } from 'vitest'
import {
  formatClock,
  formatCountdown,
  formatDuration,
  formatSpokenDuration,
} from '@/lib/time/format'

describe('formatClock', () => {
  it.each([
    [0, '00:00:00'],
    [59, '00:00:59'],
    [60, '00:01:00'],
    [3599, '00:59:59'],
    [3600, '01:00:00'],
    [36_000 + 61, '10:01:01'],
    [100 * 3600, '100:00:00'],
    [12.9, '00:00:12'],
    [-5, '00:00:00'],
  ])('formats %d s as %s', (seconds, expected) => {
    expect(formatClock(seconds)).toBe(expected)
  })
})

describe('formatCountdown', () => {
  it.each([
    [0, '00:00'],
    [59, '00:59'],
    [25 * 60, '25:00'],
    [25 * 60 - 1, '24:59'],
    [59 * 60 + 59, '59:59'],
    [3600, '1:00:00'],
    [2 * 3600 - 1, '1:59:59'],
    [-5, '00:00'],
    [61.9, '01:01'],
  ])('formats %s s as %s', (seconds, expected) => {
    expect(formatCountdown(seconds)).toBe(expected)
  })
})

describe('formatSpokenDuration', () => {
  it.each([
    [0, '0 segundos'],
    [1, '1 segundo'],
    [45, '45 segundos'],
    [60, '1 minuto'],
    [61, '1 minuto y 1 segundo'],
    [125, '2 minutos y 5 segundos'],
    [3600, '1 hora'],
    [3600 + 300, '1 hora y 5 minutos'],
    [2 * 3600 + 5 * 60 + 3, '2 horas, 5 minutos y 3 segundos'],
    [3600 + 1, '1 hora y 1 segundo'],
  ])('says %d s as "%s"', (seconds, expected) => {
    expect(formatSpokenDuration(seconds)).toBe(expected)
  })
})

describe('formatDuration', () => {
  it.each([
    [0, '0 min'],
    [59, '0 min'],
    [60, '1 min'],
    [25 * 60 + 59, '25 min'],
    [3600, '1 h'],
    [3600 + 25 * 60, '1 h 25 min'],
    [2 * 3600, '2 h'],
    [10 * 3600 + 5 * 60, '10 h 5 min'],
    [-5, '0 min'],
  ])('formats %d s as "%s"', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected)
  })
})
