import { getState } from './store'

let ctx: AudioContext | null = null

function tone(freqs: number[], dur = 0.09, type: OscillatorType = 'sine', gap = 0.07, vol = 0.12) {
  if (!getState().settings.sound) return
  try {
    ctx ??= new AudioContext()
    const t0 = ctx.currentTime
    freqs.forEach((f, i) => {
      const o = ctx!.createOscillator()
      const g = ctx!.createGain()
      o.type = type
      o.frequency.value = f
      const t = t0 + i * gap
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      o.connect(g).connect(ctx!.destination)
      o.start(t)
      o.stop(t + dur + 0.02)
    })
  } catch { /* audio not available */ }
}

export const sfx = {
  correct: () => { tone([660, 880], 0.12, 'triangle'); navigator.vibrate?.(12) },
  wrong: () => { tone([220, 175], 0.16, 'sawtooth', 0.09, 0.06); navigator.vibrate?.(60) },
  combo: () => tone([660, 880, 1175], 0.1, 'triangle', 0.06),
  win: () => tone([523, 659, 784, 1047], 0.16, 'triangle', 0.1),
  tap: () => tone([440], 0.04, 'sine', 0, 0.05),
}
