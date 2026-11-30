function splitDuration(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  return {
    hours: Math.floor(seconds / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
  }
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** Formats a duration as `HH:MM:SS` (hours keep growing past 99). */
export function formatClock(totalSeconds: number): string {
  const { hours, minutes, seconds } = splitDuration(totalSeconds)
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

/**
 * Formats a countdown as `MM:SS`, or `H:MM:SS` from one hour up
 * (e.g. "24:59", "1:59:59").
 */
export function formatCountdown(totalSeconds: number): string {
  const { hours, minutes, seconds } = splitDuration(totalSeconds)
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`
}

function unit(value: number, singular: string, plural: string): string {
  return `${value} ${value === 1 ? singular : plural}`
}

/**
 * Spanish spoken form of a duration for screen readers,
 * e.g. "1 hora, 5 minutos y 3 segundos". Zero units are left out.
 */
export function formatSpokenDuration(totalSeconds: number): string {
  const { hours, minutes, seconds } = splitDuration(totalSeconds)
  const parts = [
    hours > 0 ? unit(hours, 'hora', 'horas') : null,
    minutes > 0 ? unit(minutes, 'minuto', 'minutos') : null,
    seconds > 0 ? unit(seconds, 'segundo', 'segundos') : null,
  ].filter((part): part is string => part !== null)

  if (parts.length === 0) return '0 segundos'
  if (parts.length === 1) return parts[0]
  return `${parts.slice(0, -1).join(', ')} y ${parts.at(-1)}`
}

/**
 * Short duration in whole minutes, rounded down: "25 min", "2 h",
 * "1 h 25 min".
 */
export function formatDuration(totalSeconds: number): string {
  const { hours, minutes } = splitDuration(totalSeconds)
  if (hours === 0) return `${minutes} min`
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`
}
