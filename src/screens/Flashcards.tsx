import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo } from 'motion/react'
import { Check, RotateCcw, Shuffle, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DeWord, Ipa, SpeakButton } from '@/components/bits'
import type { Word } from '@/lib/data'
import { addXp, getState, grade, isKnown, recordCard, useStore } from '@/lib/store'
import { speak } from '@/lib/speech'
import { sfx } from '@/lib/sfx'
import { shuffle } from '@/lib/utils'

export default function Flashcards({ words }: { words: Word[] }) {
  const lv = useStore((s) => s.lv)
  const [onlyNew, setOnlyNew] = useState(true)
  const [seed, setSeed] = useState(0)
  const deck = useMemo(() => {
    const left = words.filter((w) => !isKnown(getState().lv, w.id))
    return shuffle(onlyNew && left.length ? left : words)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, onlyNew, seed])
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  const [dir, setDir] = useState(1)
  const [score, setScore] = useState({ got: 0, again: 0 })
  const w = deck[i]
  const auto = useStore((s) => s.settings.autoplay)

  useEffect(() => { setI(0); setScore({ got: 0, again: 0 }) }, [deck])
  useEffect(() => { if (w && auto) speak(w.say) }, [w, auto])

  const answer = (got: boolean) => {
    if (!w) return
    grade(w.id, got)
    recordCard()
    if (got) { addXp(2); sfx.correct() } else sfx.tap()
    setDir(got ? 1 : -1)
    setScore((s) => ({ got: s.got + (got ? 1 : 0), again: s.again + (got ? 0 : 1) }))
    setFlip(false)
    setI((n) => n + 1)
  }

  if (!w) {
    return (
      <div className="surface pop-in grid place-items-center gap-4 rounded-3xl p-8 text-center">
        <div className="text-5xl font-black text-das">{score.got}<span className="text-muted-foreground">/{deck.length}</span></div>
        <p className="text-lg font-bold">Deck finished! You knew {score.got} and will repeat {score.again}.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button size="lg" onClick={() => setSeed((n) => n + 1)}><RotateCcw /> Go again</Button>
        </div>
        <p className="text-sm text-muted-foreground">{words.filter((x) => isKnown(lv, x.id)).length} of {words.length} words mastered in this topic.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm font-bold text-muted-foreground">
        <span>Card {i + 1} of {deck.length}</span>
        <span className="flex gap-3"><span className="text-das">✓ {score.got}</span><span className="text-die">↺ {score.again}</span></span>
      </div>
      <div className="relative h-[clamp(300px,48dvh,420px)] select-none">
        <AnimatePresence custom={dir} initial={false}>
          <SwipeCard key={w.id + i} w={w} flip={flip} onFlip={() => setFlip((f) => !f)} onAnswer={answer} dir={dir} />
        </AnimatePresence>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button size="lg" className="chunky h-14 bg-white/10 text-die hover:bg-white/15" onClick={() => answer(false)}><Undo2 /> Not yet</Button>
        <Button size="lg" className="chunky h-14 bg-das text-black hover:bg-das/90" onClick={() => answer(true)}><Check /> I know it</Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>Tap to turn · swipe right if you know it, left to repeat</span>
        <span className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => setOnlyNew((v) => !v)}>{onlyNew ? 'Only new words' : 'All words'}</Button>
          <Button variant="ghost" size="sm" onClick={() => setSeed((n) => n + 1)}><Shuffle /> Shuffle</Button>
        </span>
      </div>
    </div>
  )
}

function SwipeCard({ w, flip, onFlip, onAnswer, dir }: { w: Word; flip: boolean; onFlip: () => void; onAnswer: (got: boolean) => void; dir: number }) {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-220, 220], [-12, 12])
  const yes = useTransform(x, [20, 110], [0, 1])
  const no = useTransform(x, [-110, -20], [1, 0])

  const onDragEnd = (_: unknown, info: PanInfo) => {
    // momentum: a quick flick is enough, no need to cross the threshold
    if (info.offset.x > 110 || info.velocity.x > 500) onAnswer(true)
    else if (info.offset.x < -110 || info.velocity.x < -500) onAnswer(false)
  }

  return (
    <motion.div
      className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
      style={{ x, rotate }}
      drag="x"
      dragSnapToOrigin
      dragElastic={0.7}
      onDragEnd={onDragEnd}
      custom={dir}
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.25, ease: [0.23, 1, 0.32, 1] } }}
      exit={reduce ? { opacity: 0 } : { x: dir * 420, opacity: 0, rotate: dir * 14, transition: { duration: 0.28, ease: [0.23, 1, 0.32, 1] } }}
      onTap={onFlip}
    >
      <div className="h-full [perspective:1200px]">
        <div
          className="relative h-full transition-transform duration-500 [transform-style:preserve-3d]"
          style={{ transform: flip ? 'rotateY(180deg)' : 'none', transitionTimingFunction: 'var(--ease-out)' }}
        >
          <Face>
            <motion.span style={{ opacity: yes }} className="absolute left-5 top-5 rotate-[-8deg] rounded-lg border-2 border-das px-2 py-0.5 text-sm font-black text-das">KANN ICH</motion.span>
            <motion.span style={{ opacity: no }} className="absolute right-5 top-5 rotate-[8deg] rounded-lg border-2 border-die px-2 py-0.5 text-sm font-black text-die">NOCHMAL</motion.span>
            <div className="text-[clamp(30px,8vw,48px)] font-black leading-tight tracking-tight"><DeWord w={w} /></div>
            <Ipa w={w} className="text-base" />
            <div onPointerDownCapture={(e) => e.stopPropagation()}><SpeakButton w={w} size="lg" slowToo /></div>
            <span className="text-sm font-semibold text-muted-foreground">tap to see the meaning</span>
          </Face>
          <Face back>
            <div className="text-[clamp(26px,7vw,40px)] font-black leading-tight tracking-tight">{w.en}</div>
            <div className="text-lg font-bold"><DeWord w={w} /></div>
            {w.pl && <div className="rounded-full bg-muted px-3 py-1 text-sm font-bold">Plural: die {w.pl}</div>}
            <div onPointerDownCapture={(e) => e.stopPropagation()}><SpeakButton w={w} size="md" slowToo /></div>
          </Face>
        </div>
      </div>
    </motion.div>
  )
}

function Face({ children, back }: { children: React.ReactNode; back?: boolean }) {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-3xl border border-white/10 bg-[radial-gradient(120%_80%_at_50%_0%,#1c1c26,#0e0e12)] p-6 text-center shadow-[0_24px_50px_-24px_rgba(0,0,0,0.9)] [backface-visibility:hidden]"
      style={back ? { transform: 'rotateY(180deg)' } : undefined}
    >
      {children}
    </div>
  )
}
