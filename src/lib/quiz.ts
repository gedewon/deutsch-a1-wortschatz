import { ARTICLE_NOUNS, TOPIC_BY_ID, WORDS, WORD_BY_ID, bare, type Word } from './data'
import { getState } from './store'
import { hasGermanVoice } from './speech'
import { shuffle } from './utils'

export type Kind = 'de2en' | 'en2de' | 'listen' | 'article' | 'spell'
export type Question = { kind: Kind; w: Word; options: string[]; answer: string }

const sameKind = (a: Word, b: Word) => (!!a.a === !!b.a)

function distractors(w: Word, pool: Word[], field: 'de' | 'en', n = 3): string[] {
  const seen = new Set([w[field], w.en, w.de])
  const out: string[] = []
  const take = (cands: Word[]) => {
    for (const c of shuffle(cands)) {
      if (out.length >= n) return
      if (seen.has(c[field]) || seen.has(c.en)) continue
      seen.add(c[field]); seen.add(c.en)
      out.push(c[field])
    }
  }
  take(pool.filter((c) => c.id !== w.id && sameKind(c, w)))
  take(pool.filter((c) => c.id !== w.id))
  take(WORDS.filter((c) => c.id !== w.id && sameKind(c, w)))
  return out
}

function pickKind(w: Word, voice: boolean): Kind {
  const kinds: Kind[] = ['de2en', 'de2en', 'en2de', 'en2de']
  if (voice) kinds.push('listen', 'listen')
  if (w.a && ARTICLE_NOUNS.includes(w)) kinds.push('article', 'article')
  if (w.say.split(' ').length <= 3 && w.say.length <= 22) kinds.push('spell')
  return kinds[Math.floor(Math.random() * kinds.length)]
}

export function makeQuestion(w: Word, pool: Word[], kind?: Kind): Question {
  const k = kind ?? pickKind(w, hasGermanVoice())
  switch (k) {
    case 'de2en':
      return { kind: k, w, answer: w.en, options: shuffle([w.en, ...distractors(w, pool, 'en')]) }
    case 'en2de':
    case 'listen':
      return { kind: k, w, answer: w.de, options: shuffle([w.de, ...distractors(w, pool, 'de')]) }
    case 'article':
      return { kind: k, w, answer: w.a!, options: ['der', 'die', 'das'] }
    case 'spell':
      return { kind: k, w, answer: w.a ? bare(w) : w.say, options: [] }
  }
}

/** pick words, weakest first with a little randomness */
function weakest(words: Word[], n: number) {
  const lv = getState().lv
  return shuffle(words)
    .map((w) => ({ w, s: (lv[w.id] ?? 0) + Math.random() * 1.5 }))
    .sort((a, b) => a.s - b.s)
    .slice(0, n)
    .map((x) => x.w)
}

export type Mode = { key: string; title: string; questions: Question[] }

export function buildQuiz(mode: string): Mode {
  if (mode === 'mix') {
    const ws = weakest(WORDS, 15)
    return { key: 'mix', title: 'Mixed review', questions: shuffle(ws).map((w) => makeQuestion(w, WORDS.filter((x) => x.t === w.t))) }
  }
  if (mode === 'miss') {
    const ids = getState().miss.slice(0, 15)
    const ws = ids.map((id) => WORD_BY_ID.get(id)).filter(Boolean) as Word[]
    return { key: 'miss', title: 'Fix my mistakes', questions: shuffle(ws).map((w) => makeQuestion(w, WORDS.filter((x) => x.t === w.t))) }
  }
  const t = TOPIC_BY_ID.get(mode)!
  const n = Math.min(10, t.words.length)
  return { key: t.id, title: t.name, questions: weakest(t.words, n).map((w) => makeQuestion(w, t.words)) }
}
