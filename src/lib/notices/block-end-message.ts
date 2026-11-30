import type { BlockEnd } from '@/lib/time/block-end'

export type BlockEndMessage = { title: string; body: string }

/** Text of the browser notification shown when a Pomodoro block ends. */
export function getBlockEndMessage({
  phase,
  nextBreak,
}: BlockEnd): BlockEndMessage {
  const title = phase === 'focus' ? 'Fin del foco' : 'Fin del descanso'
  if (!nextBreak) {
    return { title, body: 'Cuando quieras, empieza el siguiente foco' }
  }
  const kind = nextBreak.phase === 'longBreak' ? 'largo' : 'corto'
  return {
    title,
    body: `Empieza tu descanso ${kind} de ${nextBreak.minutes} min`,
  }
}
