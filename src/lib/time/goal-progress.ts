/** Progress towards a daily or weekly goal (RF-22). */
export type GoalProgress = {
  /** Percentage of the goal reached, rounded down; can exceed 100. */
  percent: number
  /** Share of the goal reached, from 0 to 1 (capped), for the bar. */
  ratio: number
  /** Whether the recorded time meets the goal. */
  reached: boolean
  /** Seconds still needed to meet the goal; 0 once reached. */
  remainingSeconds: number
  /** The goal in seconds. */
  goalSeconds: number
}

/**
 * Progress of `seconds` of recorded time towards a goal of `goalMinutes`.
 * The percentage is rounded down, so "100 %" is only shown once the goal is
 * really met. Returns `null` when there is no goal.
 */
export function getGoalProgress(
  seconds: number,
  goalMinutes: number | null,
): GoalProgress | null {
  if (goalMinutes === null || !(goalMinutes > 0)) return null

  const goalSeconds = goalMinutes * 60
  const done = Math.max(0, seconds)
  const exactRatio = done / goalSeconds
  return {
    percent: Math.floor(exactRatio * 100),
    ratio: Math.min(1, exactRatio),
    reached: done >= goalSeconds,
    remainingSeconds: Math.max(0, goalSeconds - done),
    goalSeconds,
  }
}
