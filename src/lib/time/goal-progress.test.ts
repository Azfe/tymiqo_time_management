import { describe, expect, it } from 'vitest'
import { getGoalProgress } from '@/lib/time/goal-progress'

describe('getGoalProgress', () => {
  it('returns null without a goal', () => {
    expect(getGoalProgress(3600, null)).toBeNull()
  })

  it('returns null for a goal that is not positive', () => {
    expect(getGoalProgress(3600, 0)).toBeNull()
    expect(getGoalProgress(3600, -60)).toBeNull()
  })

  it('is 0 % with no time recorded', () => {
    expect(getGoalProgress(0, 60)).toEqual({
      percent: 0,
      ratio: 0,
      reached: false,
      remainingSeconds: 3600,
      goalSeconds: 3600,
    })
  })

  it('is 50 % with 30 min of a 1 h goal (CP-09)', () => {
    expect(getGoalProgress(30 * 60, 60)).toEqual({
      percent: 50,
      ratio: 0.5,
      reached: false,
      remainingSeconds: 1800,
      goalSeconds: 3600,
    })
  })

  it('is reached at exactly 100 %', () => {
    expect(getGoalProgress(3600, 60)).toEqual({
      percent: 100,
      ratio: 1,
      reached: true,
      remainingSeconds: 0,
      goalSeconds: 3600,
    })
  })

  it('shows the real percentage over 100 % and caps the ratio at 1', () => {
    expect(getGoalProgress(90 * 60, 60)).toEqual({
      percent: 150,
      ratio: 1,
      reached: true,
      remainingSeconds: 0,
      goalSeconds: 3600,
    })
  })

  it('rounds the percentage down', () => {
    // 1 min of a 3 h goal is 0.55 %.
    expect(getGoalProgress(60, 180)?.percent).toBe(0)
    // 2 h of a 3 h goal is 66.6 %.
    expect(getGoalProgress(2 * 3600, 180)?.percent).toBe(66)
  })

  it('does not show 100 % until the goal is met', () => {
    const progress = getGoalProgress(3599, 60)
    expect(progress?.percent).toBe(99)
    expect(progress?.reached).toBe(false)
    expect(progress?.remainingSeconds).toBe(1)
  })

  it('treats negative time as none', () => {
    expect(getGoalProgress(-120, 60)?.percent).toBe(0)
    expect(getGoalProgress(-120, 60)?.remainingSeconds).toBe(3600)
  })
})
