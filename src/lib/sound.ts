/**
 * Tiny sound effects made in the browser with the Web Audio API: no audio files, no licences,
 * works offline. Only ever played in response to a tap.
 */

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext }

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  const Ctor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext
  if (!Ctor) return null
  ctx ??= new Ctor()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** One short sine "blip" that slides in pitch, with a fast fade in and out so it never clicks. */
function blip(c: AudioContext, at: number, from: number, to: number, length: number, volume: number) {
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + length)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(gain).connect(c.destination)
  osc.start(at)
  osc.stop(at + length + 0.02)
}

/** The cup toy: a soft "bloop" as it squashes, then three little pops as the pearls hop. */
export function playBoba(): void {
  try {
    const c = audio()
    if (!c) return
    const t = c.currentTime
    // Slightly different pitch every tap so it doesn't get repetitive.
    const pitch = 0.9 + Math.random() * 0.2
    blip(c, t, 170 * pitch, 420 * pitch, 0.18, 0.32)
    ;[0.09, 0.15, 0.21].forEach((delay, i) => {
      blip(c, t + delay, (620 + i * 150) * pitch, (940 + i * 170) * pitch, 0.07, 0.1)
    })
  } catch {
    /* Sound is a bonus: if the browser refuses, the toy still works silently. */
  }
}
