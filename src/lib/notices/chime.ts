/**
 * Short, gentle chime played when a Pomodoro block ends (RF-12), generated
 * with the Web Audio API (no audio file). Browser only.
 *
 * Browsers only let an `AudioContext` start after a user gesture, so
 * `unlockChime()` is called from clicks (start, resume…). The context then
 * stays usable when the block ends later, also in a background tab. Every
 * failure (no Web Audio, context blocked) is silent: the notice also has a
 * visual and an `aria-live` part.
 */

/** Two soft sine tones: frequency (Hz) and start offset (s). */
const TONES = [
  { frequency: 659.25, offset: 0 },
  { frequency: 880, offset: 0.22 },
] as const
const TONE_SECONDS = 0.5
const PEAK_GAIN = 0.12

let context: AudioContext | null = null

function getAudioContextClass(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null
  return window.AudioContext ?? null
}

/** Creates the context, or `null` if Web Audio is missing or blocked. */
function ensureContext(): AudioContext | null {
  if (context) return context
  const AudioContextClass = getAudioContextClass()
  if (!AudioContextClass) return null
  try {
    context = new AudioContextClass()
  } catch {
    return null
  }
  return context
}

/** Call from a user gesture so the chime can play later. */
export function unlockChime(): void {
  const audio = ensureContext()
  if (audio?.state === 'suspended') audio.resume().catch(() => {})
}

function playTone(audio: AudioContext, frequency: number, startAt: number) {
  const oscillator = audio.createOscillator()
  const gain = audio.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.value = frequency
  // Soft attack and exponential fade, so the tone does not click.
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(PEAK_GAIN, startAt + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + TONE_SECONDS)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start(startAt)
  oscillator.stop(startAt + TONE_SECONDS)
}

function schedule(audio: AudioContext): void {
  try {
    const now = audio.currentTime
    TONES.forEach(({ frequency, offset }) =>
      playTone(audio, frequency, now + offset),
    )
  } catch {
    // The context was closed or the browser refused: stay silent.
  }
}

/**
 * Plays the chime. Without a context unlocked by a gesture, it only
 * creates one if the page has already had a user interaction (otherwise
 * the browser would block it and warn in the console).
 */
export function playChime(): void {
  const hasInteracted =
    typeof navigator !== 'undefined' &&
    navigator.userActivation?.hasBeenActive === true
  const audio = context ?? (hasInteracted ? ensureContext() : null)
  if (!audio) return
  if (audio.state === 'running') {
    schedule(audio)
    return
  }
  audio
    .resume()
    .then(() => schedule(audio))
    .catch(() => {})
}
