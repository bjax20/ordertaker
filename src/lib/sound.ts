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
function blip(c: AudioContext, at: number, from: number, to: number, length: number, volume: number, out: AudioNode = c.destination) {
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + length)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(gain).connect(out)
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

/*
 * Sugar and ice: when you pick a level you hear it. Each kind keeps one "voice": picking again (or
 * dragging along the slider) fades out the previous sound, so they never pile up.
 */
const voices = new Map<string, GainNode>()

function voice(c: AudioContext, kind: string): GainNode {
  const old = voices.get(kind)
  if (old) {
    old.gain.setTargetAtTime(0, c.currentTime, 0.015)
    setTimeout(() => old.disconnect(), 200)
  }
  const out = c.createGain()
  out.connect(c.destination)
  voices.set(kind, out)
  return out
}

let noise: AudioBuffer | null = null

/** One second of white noise, made once and reused for every click and hiss. */
function noiseBuffer(c: AudioContext): AudioBuffer {
  if (noise && noise.sampleRate === c.sampleRate) return noise
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return noise
}

/**
 * A soft, rounded "tink": a sine with a gentle attack and a slightly detuned twin for warmth.
 * Kept in the mid range (under ~1.6 kHz) so it never sounds sharp.
 */
function tink(c: AudioContext, out: AudioNode, at: number, freq: number, volume: number) {
  for (const detune of [0, 4]) {
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    osc.detune.value = detune
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(volume, at + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22)
    osc.connect(g).connect(out)
    osc.start(at)
    osc.stop(at + 0.25)
  }
}

/** Notes of a major pentatonic scale (C5 up): every combination sounds sweet, never sour. */
const SWEET_NOTES = [523, 587, 659, 784, 880, 1047, 1175]

/**
 * Sugar level picked: a little sprinkle of notes climbing up the scale, one more note per step,
 * so you can hear how sweet you went. 0% is a single soft low note.
 */
export function playSugar(percent: number): void {
  try {
    const c = audio()
    if (!c) return
    const out = voice(c, 'sugar')
    // Round off any remaining edge, just in case.
    const soften = c.createBiquadFilter()
    soften.type = 'lowpass'
    soften.frequency.value = 2200
    soften.connect(out)
    const t = c.currentTime
    if (percent <= 0) {
      tink(c, soften, t, 392, 0.06)
      return
    }
    // 30% → 2 notes, 50% → 3, 70% → 4, 100% → 5, 120% → 6.
    const notes = Math.min(SWEET_NOTES.length, Math.max(1, Math.round(1 + percent / 24)))
    for (let i = 0; i < notes; i++) {
      tink(c, soften, t + i * 0.055, SWEET_NOTES[i], 0.07 - i * 0.005)
    }
  } catch {
    /* Sound is a bonus. */
  }
}

/**
 * One ice cube hitting another (or the cup): a sharp click plus a few inharmonic partials that ring
 * for a few tens of milliseconds, which is what makes it read as "ice" rather than a bell.
 */
function clink(c: AudioContext, out: AudioNode, at: number, pitch: number, volume: number) {
  const partials = [
    { ratio: 1, decay: 0.09, gain: 1 },
    { ratio: 2.32, decay: 0.055, gain: 0.55 },
    { ratio: 4.25, decay: 0.03, gain: 0.3 },
  ]
  for (const p of partials) {
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.frequency.value = pitch * p.ratio * (0.98 + Math.random() * 0.04)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(volume * p.gain, at + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, at + p.decay)
    osc.connect(g).connect(out)
    osc.start(at)
    osc.stop(at + p.decay + 0.02)
  }
  const click = c.createBufferSource()
  click.buffer = noiseBuffer(c)
  const hp = c.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 3000
  const g = c.createGain()
  g.gain.setValueAtTime(volume * 0.8, at)
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.008)
  click.connect(hp).connect(g).connect(out)
  click.start(at, Math.random() * 0.9, 0.01)
}

/** Filtered noise that swells and fades: steam for Warm/Hot. */
function hiss(c: AudioContext, out: AudioNode, at: number, length: number, volume: number) {
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c)
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 5500
  bp.Q.value = 0.7
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(volume, at + length * 0.3)
  g.gain.exponentialRampToValueAtTime(0.0001, at + length)
  src.connect(bp).connect(g).connect(out)
  src.start(at, 0, length + 0.05)
}

const CUBES: Record<string, number> = { 'More Ice': 7, Normal: 5, 'Less Ice': 3 }

/** Ice level picked: cubes dropping into the cup (more ice, more clinks), a plop for none, steam for warm/hot. */
export function playIce(level: string): void {
  try {
    const c = audio()
    if (!c) return
    const out = voice(c, 'ice')
    const t = c.currentTime
    const cubes = CUBES[level]
    if (cubes) {
      // Cubes tumble in: the first hits are loud and close together, then they settle.
      let at = t
      let volume = 0.22
      for (let i = 0; i < cubes; i++) {
        clink(c, out, at, 1700 + Math.random() * 1700, volume * (0.7 + Math.random() * 0.3))
        at += 0.03 + Math.random() * 0.05 + i * 0.012
        volume *= 0.82
      }
    } else if (level === 'Warm' || level === 'Hot') {
      hiss(c, out, t, level === 'Hot' ? 0.6 : 0.35, level === 'Hot' ? 0.09 : 0.05)
    } else {
      // No ice: just a soft liquid plop.
      blip(c, t, 320, 140, 0.12, 0.14, out)
    }
  } catch {
    /* Sound is a bonus. */
  }
}

/**
 * A drink was added: a quick, soft two-note "ta-da" upward (a third note when several were added
 * at once). Same rounded tones as the sugar notes, so the app sounds like one family.
 */
export function playAdded(count = 1): void {
  try {
    const c = audio()
    if (!c) return
    const out = voice(c, 'added')
    const soften = c.createBiquadFilter()
    soften.type = 'lowpass'
    soften.frequency.value = 2400
    soften.connect(out)
    const t = c.currentTime
    const notes = count > 1 ? [659, 784, 1047] : [784, 1047]
    notes.forEach((f, i) => tink(c, soften, t + i * 0.085, f, 0.08))
  } catch {
    /* Sound is a bonus. */
  }
}
