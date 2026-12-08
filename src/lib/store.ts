import { useSyncExternalStore } from 'react'
import { dayKey } from './utils'
import { ACHIEVEMENTS } from './achievements'
import { TOPICS, WORD_BY_ID } from './data'

export type Settings = { sound: boolean; autoplay: boolean; slow: boolean }
export type Stats = { quizzes: number; perfect: number; bestCombo: number; goals: number; cards: number }
export type State = {
  xp: number
  streak: number
  bestStreak: number
  lastDay: string // last day XP was earned
  today: string
  todayXp: number
  goal: number
  goalDay: string // last day the daily goal was celebrated
  lv: Record<string, number> // word id -> mastery 0..5
  best: Record<string, number> // topic/mode -> best stars (or blitz score)
  miss: string[] // recently missed word ids
  ach: string[] // unlocked achievement ids
  stats: Stats
  settings: Settings
}

export type AppEvent =
  | { type: 'levelup'; level: number }
  | { type: 'goal' }
  | { type: 'ach'; id: string }
  | { type: 'mastered'; topic: string }

const KEY = 'a1-wortschatz:v1'
const initial: State = {
  xp: 0, streak: 0, bestStreak: 0, lastDay: '', today: dayKey(), todayXp: 0, goal: 50, goalDay: '',
  lv: {}, best: {}, miss: [], ach: [],
  stats: { quizzes: 0, perfect: 0, bestCombo: 0, goals: 0, cards: 0 },
  settings: { sound: true, autoplay: true, slow: false },
}

function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (s) return { ...initial, ...s, stats: { ...initial.stats, ...s.stats }, settings: { ...initial.settings, ...s.settings } }
  } catch { /* storage unavailable */ }
  return initial
}

let state = load()
const subs = new Set<() => void>()
const evSubs = new Set<(e: AppEvent) => void>()

export function onEvent(f: (e: AppEvent) => void) {
  evSubs.add(f)
  return () => { evSubs.delete(f) }
}
function emit(e: AppEvent) {
  // let the UI settle (e.g. the answer sheet) before celebrating
  setTimeout(() => evSubs.forEach((f) => f(e)), 350)
}

function set(next: State) {
  // unlock achievements as a side effect of any change
  const fresh = ACHIEVEMENTS.filter((a) => !next.ach.includes(a.id) && a.test(next))
  if (fresh.length) next = { ...next, ach: [...next.ach, ...fresh.map((a) => a.id)] }
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  subs.forEach((f) => f())
  fresh.forEach((a, i) => setTimeout(() => emit({ type: 'ach', id: a.id }), i * 900))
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
  const todayXp = (s.today === today ? s.todayXp : 0) + n
  const before = levelInfo(s.xp).level
  const after = levelInfo(s.xp + n).level
  const goalHit = todayXp >= s.goal && s.goalDay !== today
  set({
    ...s, xp: s.xp + n, streak, bestStreak: Math.max(s.bestStreak, streak), lastDay: today, today, todayXp,
    goalDay: goalHit ? today : s.goalDay,
    stats: goalHit ? { ...s.stats, goals: s.stats.goals + 1 } : s.stats,
  })
  if (after > before) emit({ type: 'levelup', level: after })
  else if (goalHit) emit({ type: 'goal' })
}

function topicDone(lv: Record<string, number>, topic: string) {
  const t = TOPICS.find((x) => x.id === topic)
  return !!t && t.words.every((w) => (lv[w.id] ?? 0) >= 3)
}

export function grade(id: string, correct: boolean) {
  const cur = state.lv[id] ?? 0
  const lv = { ...state.lv, [id]: correct ? Math.min(5, cur + 1) : 0 }
  let miss = state.miss.filter((m) => m !== id)
  if (!correct) miss = [id, ...miss].slice(0, 60)
  const topic = WORD_BY_ID.get(id)?.t
  const wasDone = topic ? topicDone(state.lv, topic) : true
  set({ ...state, lv, miss })
  if (topic && !wasDone && topicDone(lv, topic)) emit({ type: 'mastered', topic })
}

export function setLevel(id: string, n: number) {
  const topic = WORD_BY_ID.get(id)?.t
  const wasDone = topic ? topicDone(state.lv, topic) : true
  const lv = { ...state.lv, [id]: n }
  set({ ...state, lv, miss: n >= 3 ? state.miss.filter((m) => m !== id) : state.miss })
  if (topic && !wasDone && topicDone(lv, topic)) emit({ type: 'mastered', topic })
}

export function recordQuiz(r: { perfect: boolean; combo: number }) {
  const st = state.stats
  set({ ...state, stats: { ...st, quizzes: st.quizzes + 1, perfect: st.perfect + (r.perfect ? 1 : 0), bestCombo: Math.max(st.bestCombo, r.combo) } })
}

export function recordCard() {
  set({ ...state, stats: { ...state.stats, cards: state.stats.cards + 1 } })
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
  state = { ...initial, settings: state.settings, today: dayKey() }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  subs.forEach((f) => f())
}

export const isKnown = (lv: Record<string, number>, id: string) => (lv[id] ?? 0) >= 3

export function levelInfo(xp: number) {
  // level n needs 50 * (n-1)^2 total XP
  const level = Math.floor(Math.sqrt(xp / 50)) + 1
  const lo = 50 * (level - 1) ** 2
  const hi = 50 * level ** 2
  return { level, into: xp - lo, span: hi - lo }
}
