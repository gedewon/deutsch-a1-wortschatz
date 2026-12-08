import raw from '@/data/words.json'
import {
  AlarmClock, ArrowLeftRight, Bike, Briefcase, CalendarDays, CalendarRange, CircleHelp, Clock, CloudSun,
  Globe, GraduationCap, Hand, Hash, HeartPulse, House, IdCard, Layers, Link2, Mail, MapPin, Palette,
  Ruler, ShoppingBag, Sparkles, TrainFront, UserRound, Users, UtensilsCrossed, Zap, type LucideIcon,
} from 'lucide-react'

export type Article = 'der' | 'die' | 'das'
export type Word = {
  id: string
  t: string
  de: string
  pl: string
  en: string
  a: Article | null
  say: string
  ipa: string
}
export type Topic = { id: string; name: string; sub: string; icon: LucideIcon; hue: string; words: Word[] }

const ICONS: Record<string, [LucideIcon, string]> = {
  about: [IdCard, '#5b8cff'], family: [Users, '#ff5fa2'], body: [HeartPulse, '#ff5577'], home: [House, '#ffb020'],
  food: [UtensilsCrossed, '#ff7a1a'], shop: [ShoppingBag, '#b57bff'], travel: [TrainFront, '#2fd3f5'],
  town: [MapPin, '#ff5a4f'], services: [Mail, '#7c8cff'], work: [Briefcase, '#94a3c8'], school: [GraduationCap, '#2ee5c4'],
  free: [Bike, '#2ee59d'], nature: [CloudSun, '#38bdf8'], greet: [Hand, '#ffc53d'], time: [Clock, '#9b7bff'],
  verbs: [Zap, '#ff5577'], modal: [Layers, '#5b8cff'], adj: [Sparkles, '#e879f9'], pron: [UserRound, '#2fd3f5'],
  q: [CircleHelp, '#ff9f1a'], prep: [ArrowLeftRight, '#2ee59d'], link: [Link2, '#a3acc2'],
  numbers: [Hash, '#5b8cff'], clock: [AlarmClock, '#ff5577'], days: [CalendarDays, '#2ee5c4'],
  months: [CalendarRange, '#ffb020'], measure: [Ruler, '#a3acc2'], countries: [Globe, '#38bdf8'], colours: [Palette, '#ff5fa2'],
}

const data = raw as { topics: { id: string; name: string; sub: string }[]; words: Word[] }

export const WORDS: Word[] = data.words
export const WORD_BY_ID = new Map(WORDS.map((w) => [w.id, w]))
export const TOPICS: Topic[] = data.topics.map((t) => ({
  ...t,
  icon: ICONS[t.id]?.[0] ?? Sparkles,
  hue: ICONS[t.id]?.[1] ?? '#2563eb',
  words: WORDS.filter((w) => w.t === t.id),
}))
export const TOPIC_BY_ID = new Map(TOPICS.map((t) => [t.id, t]))

export const SECTIONS: { title: string; ids: string[] }[] = [
  { title: 'Everyday life', ids: ['about', 'family', 'body', 'home', 'food', 'shop', 'travel', 'town', 'services', 'work', 'school', 'free', 'nature', 'greet'] },
  { title: 'Grammar words', ids: ['verbs', 'modal', 'adj', 'pron', 'q', 'prep', 'link', 'time'] },
  { title: 'Numbers, time & the world', ids: ['numbers', 'clock', 'days', 'months', 'measure', 'countries', 'colours'] },
]

/** German word without its leading article: "der Bahnhof" → "Bahnhof" */
export function bare(w: Word) {
  return w.a ? w.de.slice(w.a.length).trim() : w.de
}

/** nouns that can be used in der/die/das questions */
export const ARTICLE_NOUNS = WORDS.filter((w) => w.a && !w.de.includes('/') && !w.de.includes('('))

export function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/^(der|die|das)\s+/, '')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** the same word for everyone on a given day */
export function wordOfDay(d = new Date()) {
  const k = d.getFullYear() * 1000 + Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 864e5)
  let h = k
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16
  const pool = WORDS.filter((w) => w.t !== 'numbers' && w.t !== 'clock' && w.t !== 'pron' && w.t !== 'link')
  return pool[Math.abs(h) % pool.length]
}
