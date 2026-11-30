/** Sessions shorter than this are discarded (business rule 7). */
export const MIN_SESSION_SECONDS = 60

export function shouldDiscardSession(durationSeconds: number): boolean {
  return durationSeconds < MIN_SESSION_SECONDS
}

/** Whole minutes of a duration, rounded down (for "{n} min de foco"). */
export function getFocusMinutes(durationSeconds: number): number {
  return Math.floor(Math.max(0, durationSeconds) / 60)
}
