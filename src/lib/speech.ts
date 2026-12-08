import { getState } from './store'

let voice: SpeechSynthesisVoice | null = null
let ready = false
const listeners = new Set<() => void>()

const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

function pick() {
  if (!supported) return
  const all = speechSynthesis.getVoices()
  const de = all.filter((v) => v.lang?.toLowerCase().startsWith('de'))
  const score = (v: SpeechSynthesisVoice) =>
    (v.lang === 'de-DE' ? 4 : 0) +
    (/google|premium|enhanced|natural|neural/i.test(v.name) ? 3 : 0) +
    (/anna|helena|katja|petra|markus|yannick|hedda|conrad/i.test(v.name) ? 2 : 0) +
    (v.localService ? 1 : 0)
  voice = de.sort((a, b) => score(b) - score(a))[0] ?? null
  ready = true
  listeners.forEach((f) => f())
}

if (supported) {
  pick()
  speechSynthesis.addEventListener?.('voiceschanged', pick)
}

export function hasGermanVoice() {
  return supported && (!!voice || !ready)
}

export function onVoices(f: () => void) {
  listeners.add(f)
  return () => listeners.delete(f)
}

export function speak(text: string, opts: { slow?: boolean } = {}) {
  if (!supported) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'de-DE'
  if (voice) u.voice = voice
  const slow = opts.slow ?? getState().settings.slow
  u.rate = slow ? 0.6 : 0.92
  speechSynthesis.speak(u)
}
