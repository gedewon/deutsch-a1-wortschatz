import {
  Award, BookOpenCheck, Brain, Crown, Flame, GraduationCap, Layers, Rocket, Sparkles, Star, Target, Trophy, Zap, type LucideIcon,
} from 'lucide-react'
import { TOPICS, WORDS } from './data'
import type { State } from './store'

const known = (s: State) => WORDS.reduce((n, w) => n + ((s.lv[w.id] ?? 0) >= 3 ? 1 : 0), 0)
const mastered = (s: State) => TOPICS.filter((t) => t.words.every((w) => (s.lv[w.id] ?? 0) >= 3)).length
const threeStars = (s: State) => TOPICS.filter((t) => (s.best[t.id] ?? 0) >= 3).length

export type Achievement = { id: string; title: string; desc: string; icon: LucideIcon; color: string; test: (s: State) => boolean }

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'start', title: 'Los geht’s', desc: 'Earn your first XP', icon: Rocket, color: '#5b8cff', test: (s) => s.xp > 0 },
  { id: 'quiz1', title: 'Quiz-Neuling', desc: 'Finish your first quiz', icon: Target, color: '#2fd3f5', test: (s) => s.stats.quizzes >= 1 },
  { id: 'cards25', title: 'Kartenprofi', desc: 'Swipe 25 flashcards', icon: Layers, color: '#9b7bff', test: (s) => s.stats.cards >= 25 },
  { id: 'perfect', title: 'Fehlerfrei', desc: 'Score 100% in a quiz', icon: Star, color: '#ffc53d', test: (s) => s.stats.perfect >= 1 },
  { id: 'combo10', title: 'Kombo-König', desc: '10 right answers in a row', icon: Zap, color: '#ff7a1a', test: (s) => s.stats.bestCombo >= 10 },
  { id: 'goal', title: 'Tagesziel', desc: 'Reach your daily XP goal', icon: Award, color: '#2ee59d', test: (s) => s.stats.goals >= 1 },
  { id: 'streak3', title: 'Dranbleiben', desc: '3-day streak', icon: Flame, color: '#ff7a1a', test: (s) => s.bestStreak >= 3 },
  { id: 'streak7', title: 'Eine Woche!', desc: '7-day streak', icon: Flame, color: '#ff5577', test: (s) => s.bestStreak >= 7 },
  { id: 'words50', title: '50 Wörter', desc: 'Master 50 words', icon: BookOpenCheck, color: '#5b8cff', test: (s) => known(s) >= 50 },
  { id: 'words200', title: '200 Wörter', desc: 'Master 200 words', icon: Brain, color: '#9b7bff', test: (s) => known(s) >= 200 },
  { id: 'words400', title: 'Halbzeit', desc: 'Master 400 words', icon: GraduationCap, color: '#2fd3f5', test: (s) => known(s) >= 400 },
  { id: 'topic1', title: 'Themen-Meister', desc: 'Master a whole topic', icon: Trophy, color: '#ffc53d', test: (s) => mastered(s) >= 1 },
  { id: 'stars5', title: 'Sternensammler', desc: '3 stars in 5 topics', icon: Sparkles, color: '#ffc53d', test: (s) => threeStars(s) >= 5 },
  { id: 'blitz20', title: 'Blitzschnell', desc: 'Score 20 in der·die·das Blitz', icon: Zap, color: '#ffc53d', test: (s) => (s.best.blitz ?? 0) >= 20 },
  { id: 'all', title: 'A1 geschafft!', desc: 'Master all 816 words', icon: Crown, color: '#ff5577', test: (s) => known(s) >= WORDS.length },
]
