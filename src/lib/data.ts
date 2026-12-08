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
  about: [IdCard, '#2563eb'], family: [Users, '#db2777'], body: [HeartPulse, '#e11d48'], home: [House, '#d97706'],
  food: [UtensilsCrossed, '#ea580c'], shop: [ShoppingBag, '#9333ea'], travel: [TrainFront, '#0891b2'],
  town: [MapPin, '#dc2626'], services: [Mail, '#4f46e5'], work: [Briefcase, '#475569'], school: [GraduationCap, '#0d9488'],
  free: [Bike, '#16a34a'], nature: [CloudSun, '#0284c7'], greet: [Hand, '#f59e0b'], time: [Clock, '#7c3aed'],
  verbs: [Zap, '#e11d48'], modal: [Layers, '#2563eb'], adj: [Sparkles, '#c026d3'], pron: [UserRound, '#0891b2'],
  q: [CircleHelp, '#ea580c'], prep: [ArrowLeftRight, '#16a34a'], link: [Link2, '#64748b'],
  numbers: [Hash, '#2563eb'], clock: [AlarmClock, '#dc2626'], days: [CalendarDays, '#0d9488'],
  months: [CalendarRange, '#d97706'], measure: [Ruler, '#475569'], countries: [Globe, '#0284c7'], colours: [Palette, '#db2777'],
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
