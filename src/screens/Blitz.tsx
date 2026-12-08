import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { Play, RotateCcw, Timer, Trophy, X, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DeWord, SpeakButton } from '@/components/bits'
import { ARTICLE_NOUNS, bare, type Article, type Word } from '@/lib/data'
import { addXp, grade, saveBest, useStore } from '@/lib/store'
import { sfx } from '@/lib/sfx'
import { go } from '@/App'
import { cn } from '@/lib/utils'

const LEN = 60
const pick = (prev?: Word) => {
  let w: Word
  do w = ARTICLE_NOUNS[Math.floor(Math.random() * ARTICLE_NOUNS.length)]
  while (w === prev)
  return w
}
const COLORS: Record<Article, string> = { der: 'bg-[linear-gradient(160deg,#6f9bff,#3d6cf0)] shadow-[0_12px_30px_-14px_#5b8cff]', die: 'bg-[linear-gradient(160deg,#ff7090,#e8385c)] shadow-[0_12px_30px_-14px_#ff5577]', das: 'bg-[linear-gradient(160deg,#4cf0b0,#17b77a)] shadow-[0_12px_30px_-14px_#2ee59d]' }

export default function Blitz() {
  const best = useStore((s) => s.best.blitz ?? 0)
  const [phase, setPhase] = useState<'ready' | 'play' | 'done'>('ready')
  const [left, setLeft] = useState(LEN)
  const [w, setW] = useState<Word>(() => pick())
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [flash, setFlash] = useState<null | { ok: boolean; a: Article }>(null)
  const [wrong, setWrong] = useState<Word[]>([])
  const [record, setRecord] = useState(false)
  const lock = useRef(false)

  useEffect(() => {
    if (phase !== 'play') return
    const t = setInterval(() => setLeft((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [phase])

  useEffect(() => {
    if (phase === 'play' && left <= 0) {
      setPhase('done')
      setTimeout(() => dispatchEvent(new Event('a1:results')), 600)
      addXp(score * 2)
      const isRecord = saveBest('blitz', score)
      setRecord(isRecord && score > 0)
      if (isRecord && score > 0) {
        sfx.win()
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) confetti({ particleCount: 120, spread: 80, origin: { y: 0.35 } })
      }
    }
  }, [left, phase, score])

  const start = () => { dispatchEvent(new Event('a1:playing')); setScore(0); setStreak(0); setWrong([]); setLeft(LEN); setW(pick()); setFlash(null); lock.current = false; setPhase('play') }

  const answer = (a: Article) => {
    if (phase !== 'play' || lock.current) return
    const ok = a === w.a
    grade(w.id, ok)
    setFlash({ ok, a: w.a! })
    if (ok) { setScore((s) => s + 1 + (streak >= 4 ? 1 : 0)); setStreak((s) => s + 1); sfx.correct() }
    else { setStreak(0); setWrong((x) => (x.includes(w) ? x : [...x, w])); sfx.wrong() }
    lock.current = true
    setTimeout(() => { setW((p) => pick(p)); setFlash(null); lock.current = false }, ok ? 260 : 900)
  }

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const m: Record<string, Article> = { '1': 'der', '2': 'die', '3': 'das', ArrowLeft: 'der', ArrowDown: 'die', ArrowRight: 'das' }
      if (m[e.key]) answer(m[e.key])
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  })

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-safe pt-safe">
      <header className="flex items-center gap-3 py-3">
        <Button variant="ghost" size="icon-lg" aria-label="Back home" onClick={() => go('')}><X className="size-6" /></Button>
        <h1 className="flex-1 text-xl font-black tracking-tight">der · die · das Blitz</h1>
        <span className="flex items-center gap-1 text-sm font-extrabold text-gold"><Trophy className="size-4" /> {best}</span>
      </header>

      {phase === 'ready' && (
        <div className="pop-in flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <div className="flex gap-3 text-4xl font-black">
            <span className="text-der">der</span><span className="text-die">die</span><span className="text-das">das</span>
          </div>
          <p className="max-w-sm text-lg font-semibold text-muted-foreground">
            You have {LEN} seconds. Pick the right article for as many nouns as you can. Five in a row gives double points.
          </p>
          <Button size="lg" className="chunky h-14 w-full max-w-xs bg-[linear-gradient(135deg,#ffc53d,#ff9a1a)] text-lg text-black" onClick={start}><Play fill="currentColor" /> Los geht’s!</Button>
          <p className="text-sm text-muted-foreground">Keys: 1 = der · 2 = die · 3 = das</p>
        </div>
      )}

      {phase === 'play' && (
        <div className="flex flex-1 flex-col">
          <div className="flex items-center justify-between py-2 text-lg font-black">
            <span className={cn('flex items-center gap-1.5', left <= 10 && 'text-bad')}><Timer className="size-5" /> {left}s</span>
            <span className="flex items-center gap-1.5 text-gold"><Zap className="size-5" fill="currentColor" /> {score}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[linear-gradient(90deg,#ffc53d,#ff7a1a)] transition-transform duration-1000 ease-linear" style={{ transform: `translateX(-${100 - (left / LEN) * 100}%)` }} />
          </div>
          <div className="flex flex-1 flex-col items-center justify-center py-8">
            <div
              key={w.id}
              className={cn(
                'surface pop-in w-full rounded-3xl px-6 py-10 text-center transition-colors duration-150',
                flash?.ok === true && 'border-good bg-good-soft',
                flash?.ok === false && 'shake border-bad bg-bad-soft',
              )}
            >
              <div className="text-[clamp(32px,9vw,52px)] font-black leading-tight tracking-tight">
                {flash ? <DeWord w={w} /> : <><span className="text-muted-foreground/50">___ </span>{bare(w)}</>}
              </div>
              <div className="mt-2 font-semibold text-muted-foreground">{w.en}</div>
              {streak >= 5 && <div className="bump mt-3 text-sm font-black text-flame">Double points! {streak} in a row</div>}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 pb-4">
            {(['der', 'die', 'das'] as Article[]).map((a) => (
              <button key={a} onClick={() => answer(a)} className={cn('chunky h-20 rounded-2xl text-2xl font-black text-white', COLORS[a])}>{a}</button>
            ))}
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="pop-in flex flex-1 flex-col items-center gap-5 py-8 text-center">
          <div className="rainbow-text text-8xl font-black">{score}</div>
          <h2 className="text-3xl font-black tracking-tight">{record ? 'Neuer Rekord!' : score >= best * 0.8 ? 'Stark!' : 'Gut gespielt!'}</h2>
          <p className="font-semibold text-muted-foreground">+{score * 2} XP · your best is {Math.max(best, score)}</p>
          <div className="flex w-full max-w-xs flex-col gap-3">
            <Button size="lg" className="chunky h-14 text-lg" onClick={start}><RotateCcw /> Play again</Button>
            <Button size="lg" variant="outline" className="h-12" onClick={() => go('')}>Done</Button>
          </div>
          {wrong.length > 0 && (
            <section className="mt-4 w-full text-left">
              <h3 className="mb-2 font-black">Remember these</h3>
              <div className="surface divide-y divide-white/5 rounded-2xl">
                {wrong.map((x) => (
                  <div key={x.id} className="flex items-center gap-3 px-3 py-2.5">
                    <SpeakButton w={x} size="sm" />
                    <div className="flex-1 font-extrabold"><DeWord w={x} /></div>
                    <div className="text-sm text-muted-foreground">{x.en}</div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
