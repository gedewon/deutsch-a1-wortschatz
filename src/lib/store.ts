import { useSyncExternalStore } from 'react'
import { dayKey } from './utils'

export type Settings = { sound: boolean; autoplay: boolean; slow: boolean }
export type State = {
  xp: number
  streak: number
  lastDay: string // last day XP was earned
  today: string
  todayXp: number
  goal: number
  lv: Record<string, number> // word id -> mastery 0..5
  best: Record<string, number> // topic/mode -> best stars (or blitz score)
  miss: string[] // recently missed word ids
  settings: Settings
}

const KEY = 'a1-wortschatz:v1'
const initial: State = {
  xp: 0, streak: 0, lastDay: '', today: dayKey(), todayXp: 0, goal: 50,
  lv: {}, best: {}, miss: [], settings: { sound: true, autoplay: true, slow: false },
}

function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (s) return { ...initial, ...s, settings: { ...initial.settings, ...s.settings } }
  } catch { /* storage unavailable */ }
  return initial
}

let state = load()
const subs = new Set<() => void>()

function set(next: State) {
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  subs.forEach((f) => f())
}

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb) },
    () => sel(state),
  )
}
export const getState = () => state

function yesterday() {
  const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d)
}

/** streak shown today: broken if the last active day is older than yesterday */
export function liveStreak(s: State) {
  return s.lastDay === dayKey() || s.lastDay === yesterday() ? s.streak : 0
}
export function liveTodayXp(s: State) {
  return s.today === dayKey() ? s.todayXp : 0
}

export function addXp(n: number) {
  const today = dayKey()
  const s = state
  let streak = s.streak
  if (s.lastDay !== today) streak = s.lastDay === yesterday() ? s.streak + 1 : 1
  set({ ...s, xp: s.xp + n, streak, lastDay: today, today, todayXp: (s.today === today ? s.todayXp : 0) + n })
}

export function grade(id: string, correct: boolean) {
  const cur = state.lv[id] ?? 0
  const lv = { ...state.lv, [id]: correct ? Math.min(5, cur + 1) : 0 }
  let miss = state.miss.filter((m) => m !== id)
  if (!correct) miss = [id, ...miss].slice(0, 60)
  set({ ...state, lv, miss })
}

export function setLevel(id: string, n: number) {
  set({ ...state, lv: { ...state.lv, [id]: n }, miss: n >= 3 ? state.miss.filter((m) => m !== id) : state.miss })
}

export function saveBest(key: string, value: number) {
  if ((state.best[key] ?? 0) >= value) return false
  set({ ...state, best: { ...state.best, [key]: value } })
  return true
}

export function setSettings(p: Partial<Settings>) {
  set({ ...state, settings: { ...state.settings, ...p } })
}

export function resetProgress() {
  set({ ...initial, settings: state.settings, today: dayKey() })
}

export const isKnown = (lv: Record<string, number>, id: string) => (lv[id] ?? 0) >= 3

export function levelInfo(xp: number) {
  // level n needs 50 * n^2 total XP
  const level = Math.floor(Math.sqrt(xp / 50)) + 1
  const lo = 50 * (level - 1) ** 2
  const hi = 50 * level ** 2
  return { level, into: xp - lo, span: hi - lo }
}
