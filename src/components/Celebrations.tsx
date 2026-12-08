import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Toaster, toast } from 'sonner'
import confetti from 'canvas-confetti'
import { Award, Crown, Trophy } from 'lucide-react'
import { ACHIEVEMENTS } from '@/lib/achievements'
import { TOPIC_BY_ID } from '@/lib/data'
import { onEvent } from '@/lib/store'
import { sfx } from '@/lib/sfx'

const COLORS = ['#5b8cff', '#ff5577', '#2ee59d', '#ffc53d', '#9b7bff']
let showingResults = false
addEventListener('a1:results', () => { showingResults = true })
addEventListener('hashchange', () => { showingResults = false })
addEventListener('a1:playing', () => { showingResults = false })
const inGame = () => /#\/(quiz|blitz)/.test(location.hash) && !showingResults
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
function burst(n = 120) {
  if (reduced()) return
  confetti({ particleCount: n, spread: 80, startVelocity: 42, origin: { y: 0.3 }, colors: COLORS, disableForReducedMotion: true })
}

function Badge({ icon: Icon, color, title, desc }: { icon: React.ElementType; color: string; title: string; desc: string }) {
  return (
    <div className="flex w-[min(92vw,360px)] items-center gap-3 rounded-2xl border border-white/10 bg-[#121218]/95 p-3 pr-4 text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl" style={{ background: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color} 55%, white))`, boxShadow: `0 6px 20px -6px ${color}` }}>
        <Icon className="size-6 text-black/80" />
      </span>
      <div className="min-w-0">
        <div className="text-[11px] font-extrabold uppercase tracking-wide" style={{ color }}>{desc}</div>
        <div className="truncate text-base font-black">{title}</div>
      </div>
    </div>
  )
}

export default function Celebrations() {
  const [level, setLevel] = useState<number | null>(null)
  const [pending, setPending] = useState<number | null>(null)
  const reduce = useReducedMotion()

  // never interrupt a running game: hold the level-up until its results are on screen
  useEffect(() => {
    const flush = () => {
      if (pending === null || inGame()) return
      sfx.win(); burst(160); setLevel(pending); setPending(null)
    }
    flush()
    addEventListener('a1:results', flush)
    addEventListener('hashchange', flush)
    return () => { removeEventListener('a1:results', flush); removeEventListener('hashchange', flush) }
  }, [pending])

  useEffect(() => onEvent((e) => {
    if (e.type === 'ach') {
      const a = ACHIEVEMENTS.find((x) => x.id === e.id)
      if (!a) return
      sfx.combo()
      toast.custom(() => <Badge icon={a.icon} color={a.color} title={a.title} desc="Achievement unlocked" />, { duration: 3500 })
    }
    if (e.type === 'goal') {
      sfx.win(); burst(90)
      toast.custom(() => <Badge icon={Award} color="#2ee59d" title="Daily goal reached. Super!" desc="Tagesziel" />, { duration: 3500 })
    }
    if (e.type === 'mastered') {
      const t = TOPIC_BY_ID.get(e.topic)
      sfx.win(); burst(70)
      toast.custom(() => <Badge icon={Trophy} color="#ffc53d" title={`${t?.name ?? 'Topic'} mastered`} desc="Thema gemeistert" />, { duration: 3800 })
    }
    if (e.type === 'levelup') {
      if (inGame()) setPending(e.level)
      else { sfx.win(); burst(160); setLevel(e.level) }
    }
  }), [])

  return (
    <>
      <Toaster position="top-center" offset={16} mobileOffset={{ top: 'calc(env(safe-area-inset-top) + 10px)' }} toastOptions={{ unstyled: true }} />
      <AnimatePresence>
        {level !== null && (
          <motion.div
            key="lvl"
            className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-6 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}
            onClick={() => setLevel(null)}
          >
            <motion.div
              className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#0e0e13] p-8 text-center"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', duration: 0.5, bounce: 0.3 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto grid size-24 place-items-center rounded-[28px] bg-[linear-gradient(135deg,#ffc53d,#ff7a1a)] shadow-[0_14px_40px_-10px_#ff9a2a]">
                <Crown className="size-12 text-black/80" />
              </div>
              <p className="mt-6 text-sm font-extrabold uppercase tracking-wide text-gold">Level up</p>
              <h2 className="rainbow-text text-6xl font-black leading-none">{level}</h2>
              <p className="mt-3 text-muted-foreground">Du wirst immer besser! Keep going.</p>
              <button onClick={() => setLevel(null)} className="chunky press mt-6 h-12 w-full rounded-xl bg-white text-base font-black text-black">Weiter</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
