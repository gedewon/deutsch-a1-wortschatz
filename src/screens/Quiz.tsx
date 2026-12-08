import { useEffect, useMemo, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { ArrowRight, Flame, Heart, Home, RotateCcw, Turtle, Volume2, X, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { CountUp, DeWord, Ipa, SpeakButton, Star } from '@/components/bits'
import { buildQuiz, type Question } from '@/lib/quiz'
import { bare, normalize, type Word } from '@/lib/data'
import { addXp, getState, grade, recordQuiz, saveBest } from '@/lib/store'
import { speak } from '@/lib/speech'
import { sfx } from '@/lib/sfx'
import { go } from '@/App'
import { cn } from '@/lib/utils'

const PROMPT: Record<Question['kind'], string> = {
  de2en: 'What does this mean?',
  en2de: 'How do you say this in German?',
  listen: 'What do you hear?',
  article: 'der, die or das?',
  spell: 'Write it in German',
}

export default function Quiz({ mode }: { mode: string }) {
  const [round, setRound] = useState(0)
  const quiz = useMemo(() => buildQuiz(mode), [mode, round]) // eslint-disable-line react-hooks/exhaustive-deps
  const total = quiz.questions.length
  const [idx, setIdx] = useState(0)
  const [hearts, setHearts] = useState(3)
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const [xp, setXp] = useState(0)
  const [right, setRight] = useState(0)
  const [missed, setMissed] = useState<Word[]>([])
  const [picked, setPicked] = useState<string | null>(null)
  const [typed, setTyped] = useState('')
  const [done, setDone] = useState(false)
  const [shakeKey, setShakeKey] = useState(0)
  const [float, setFloat] = useState<{ k: number; n: number } | null>(null)
  const q = quiz.questions[idx]
  const back = mode === 'mix' || mode === 'miss' ? '' : `t/${mode}/quiz`

  useEffect(() => {
    dispatchEvent(new Event('a1:playing'))
    setIdx(0); setHearts(3); setCombo(0); setBestCombo(0); setXp(0); setRight(0); setMissed([]); setPicked(null); setTyped(''); setDone(false)
  }, [quiz])

  // say the word automatically where hearing it is the point (or doesn't give the answer away)
  useEffect(() => {
    if (!q || done) return
    if (q.kind === 'listen' || (q.kind === 'de2en' && getState().settings.autoplay)) {
      const t = setTimeout(() => speak(q.w.say), 250)
      return () => clearTimeout(t)
    }
  }, [q, done])

  const correct = picked !== null && (q.kind === 'spell'
    ? normalize(picked) === normalize(q.answer) || normalize(picked) === normalize(q.w.de)
    : picked === q.answer)

  function check(value: string) {
    if (picked !== null || !q) return
    setPicked(value)
    const ok = q.kind === 'spell'
      ? normalize(value) === normalize(q.answer) || normalize(value) === normalize(q.w.de)
      : value === q.answer
    grade(q.w.id, ok)
    if (ok) {
      const c = combo + 1
      const gain = 10 + Math.min(c - 1, 5) * 2
      setCombo(c); setBestCombo((b) => Math.max(b, c)); setRight((r) => r + 1); setXp((x) => x + gain)
      addXp(gain)
      setFloat({ k: Date.now(), n: gain })
      if (c >= 3 && c % 3 === 0) sfx.combo(); else sfx.correct()
    } else {
      setCombo(0); setHearts((h) => h - 1); setMissed((m) => [...m, q.w]); setShakeKey((k) => k + 1)
      sfx.wrong()
    }
    if (getState().settings.autoplay && q.kind !== 'listen') setTimeout(() => speak(q.w.say), 200)
  }

  function next() {
    if (hearts <= 0 || idx + 1 >= total) { finish(); return }
    setIdx(idx + 1); setPicked(null); setTyped('')
  }

  function finish() {
    const stars = starsFor(right, total)
    const perfect = right === total
    if (perfect) { addXp(20); setXp((x) => x + 20) }
    saveBest(quiz.key, stars)
    recordQuiz({ perfect, combo: bestCombo })
    setDone(true)
    setTimeout(() => dispatchEvent(new Event('a1:results')), 600)
    if (stars >= 2) {
      sfx.win()
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        confetti({ particleCount: perfect ? 160 : 90, spread: 75, origin: { y: 0.35 }, colors: ['#5b8cff', '#ff5577', '#2ee59d', '#ffc53d', '#9b7bff'] })
      }
    }
  }

  // keyboard: 1-4 choose, Enter continue (no animation tied to keys)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (done || !q) return
      if (e.key === 'Enter' && picked !== null) { e.preventDefault(); next() }
      if (picked === null && q.kind !== 'spell') {
        const n = Number(e.key)
        if (n >= 1 && n <= q.options.length) check(q.options[n - 1])
      }
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  })

  if (!total) {
    return (
      <Shell onClose={() => go(back)}>
        <div className="grid flex-1 place-items-center p-8 text-center">
          <div>
            <p className="text-xl font-black">Nothing to practise here yet.</p>
            <Button className="mt-4" onClick={() => go('')}>Back home</Button>
          </div>
        </div>
      </Shell>
    )
  }

  if (done) {
    return <Results title={quiz.title} right={right} total={total} xp={xp} combo={bestCombo} missed={missed} outOfHearts={hearts <= 0}
      onAgain={() => setRound((r) => r + 1)} onBack={() => go(back)} />
  }

  return (
    <Shell onClose={() => go(back)} progress={(idx / total) * 100} hearts={hearts} heartKey={shakeKey}>
      {float && <span key={float.k} className="float-up pointer-events-none fixed right-5 top-[calc(env(safe-area-inset-top)+58px)] z-30 flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-sm font-black text-black shadow-[0_6px_20px_-6px_#ffc53d]"><Zap className="size-3.5" fill="currentColor" />+{float.n} XP</span>}
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pb-56 pt-2 sm:pt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-extrabold uppercase text-muted-foreground">{PROMPT[q.kind]}</span>
          {combo >= 2 && (
            <span key={combo} className="bump flex items-center gap-1 rounded-full border border-flame/30 bg-flame/15 px-2.5 py-1 text-sm font-black text-flame shadow-[0_0_24px_-6px_var(--flame)]">
              <Flame className="size-4" fill="currentColor" /> {combo} in a row
            </span>
          )}
        </div>

        <div key={idx} className="pop-in">
          <Prompt q={q} />
          {q.kind === 'spell' ? (
            <SpellInput q={q} value={typed} setValue={setTyped} locked={picked !== null} onSubmit={() => typed.trim() && check(typed)} />
          ) : (
            <div key={shakeKey} className={cn('mt-6 grid gap-3', q.kind === 'article' ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-2', picked !== null && !correct && 'shake')}>
              {q.options.map((o, i) => (
                <OptionButton key={o} q={q} o={o} n={i + 1} picked={picked} onPick={() => check(o)} />
              ))}
            </div>
          )}
        </div>
      </main>

      <Feedback open={picked !== null} ok={correct} q={q} onNext={next} last={hearts <= 0 || idx + 1 >= total} />
    </Shell>
  )
}

function starsFor(right: number, total: number) {
  const p = total ? right / total : 0
  return p >= 0.9 ? 3 : p >= 0.7 ? 2 : p >= 0.5 ? 1 : 0
}

function Shell({ children, onClose, progress, hearts, heartKey }: { children: React.ReactNode; onClose: () => void; progress?: number; hearts?: number; heartKey?: number }) {
  return (
    <div className="flex min-h-dvh flex-col pt-safe">
      <header className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 py-3">
        <Button variant="ghost" size="icon-lg" aria-label="Quit quiz" onClick={onClose}><X className="size-6" /></Button>
        {progress !== undefined && <Progress value={progress} className="h-3.5 bg-white/10" indicatorClassName="bg-[linear-gradient(90deg,#2ee59d,#2fd3f5)]" />}
        {hearts !== undefined && (
          <span key={heartKey} className={cn('flex shrink-0 items-center gap-0.5', heartKey ? 'bump' : '')} aria-label={`${hearts} hearts left`}>
            {[0, 1, 2].map((i) => <Heart key={i} className={cn('size-6', i < hearts ? 'fill-die text-die' : 'text-muted-foreground/40')} />)}
          </span>
        )}
      </header>
      {children}
    </div>
  )
}

function Prompt({ q }: { q: Question }) {
  const big = 'text-[clamp(28px,8vw,44px)] font-black leading-tight tracking-tight break-words'
  if (q.kind === 'de2en') return (
    <div className="surface flex items-center gap-4 rounded-3xl p-5">
      <SpeakButton w={q.w} size="lg" />
      <div className="min-w-0"><div className={big}><DeWord w={q.w} /></div><Ipa w={q.w} /></div>
    </div>
  )
  if (q.kind === 'en2de') return <div className="surface rounded-3xl p-5"><div className={big}>{q.w.en}</div></div>
  if (q.kind === 'listen') return <ListenPrompt w={q.w} />
  if (q.kind === 'article') return (
    <div className="surface rounded-3xl p-6 text-center">
      <div className={big}><span className="text-muted-foreground">___ </span>{bare(q.w)}</div>
      <div className="mt-1 text-muted-foreground">{q.w.en}</div>
    </div>
  )
  return (
    <div className="surface flex items-center gap-4 rounded-3xl p-5">
      <SpeakButton w={q.w} size="lg" />
      <div><div className={big}>{q.w.en}</div><div className="text-sm font-semibold text-muted-foreground">{q.w.a ? 'Noun – the article is optional' : 'Tap the speaker for a hint'}</div></div>
    </div>
  )
}

function ListenPrompt({ w }: { w: Word }) {
  return (
    <div className="surface flex items-center justify-center gap-4 rounded-3xl p-6">
      <button onClick={() => speak(w.say)} aria-label="Play the word" className="chunky grid size-24 place-items-center rounded-3xl bg-[linear-gradient(135deg,#5b8cff,#9b7bff)] text-white shadow-[0_12px_34px_-12px_#5b8cff]">
        <Volume2 className="size-11" />
      </button>
      <button onClick={() => speak(w.say, { slow: true })} aria-label="Play slowly" className="chunky grid size-16 place-items-center rounded-2xl bg-white/10 text-foreground">
        <Turtle className="size-7" />
      </button>
    </div>
  )
}

function OptionButton({ q, o, n, picked, onPick }: { q: Question; o: string; n: number; picked: string | null; onPick: () => void }) {
  const isAnswer = o === q.answer
  const isPicked = o === picked
  const state = picked === null ? 'idle' : isAnswer ? 'right' : isPicked ? 'wrong' : 'dim'
  const art = q.kind === 'article'
  const artCls = { der: 'bg-der', die: 'bg-die', das: 'bg-das' }[o] ?? ''
  return (
    <button
      onClick={onPick}
      disabled={picked !== null}
      className={cn(
        'chunky relative flex min-h-16 items-center gap-3 rounded-2xl border-2 border-white/10 bg-card px-4 py-3 text-left text-lg font-extrabold disabled:cursor-default',
        art && 'min-h-20 justify-center border-transparent text-2xl text-white',
        art && (state === 'idle' || state === 'dim') && artCls,
        state === 'idle' && !art && 'hover:border-white/25',
        state === 'right' && 'border-good bg-good-soft text-good shadow-[0_0_28px_-8px_var(--good)]',
        state === 'wrong' && 'border-bad bg-bad-soft text-bad',
        state === 'dim' && 'opacity-45',
      )}
    >
      {!art && <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-white/15 text-xs font-black text-muted-foreground">{n}</span>}
      <span className="min-w-0">{o}</span>
    </button>
  )
}

function SpellInput({ q, value, setValue, locked, onSubmit }: { q: Question; value: string; setValue: (v: string) => void; locked: boolean; onSubmit: () => void }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus() }, [q])
  const add = (c: string) => { setValue(value + c); ref.current?.focus() }
  return (
    <form className="mt-6 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); onSubmit() }}>
      <Input ref={ref} value={value} onChange={(e) => setValue(e.target.value)} disabled={locked}
        autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false}
        placeholder="Type the German word…" className="h-14 rounded-2xl border-2 border-white/15 bg-card text-xl font-bold" aria-label="Your answer" />
      <div className="flex flex-wrap gap-2">
        {['ä', 'ö', 'ü', 'ß'].map((c) => (
          <Button key={c} type="button" variant="outline" size="icon-lg" className="text-lg" disabled={locked} onClick={() => add(c)}>{c}</Button>
        ))}
        <Button type="submit" size="lg" className="chunky ml-auto" disabled={locked || !value.trim()}>Check</Button>
      </div>
    </form>
  )
}

function Feedback({ open, ok, q, onNext, last }: { open: boolean; ok: boolean; q: Question; onNext: () => void; last: boolean }) {
  return (
    <div
      aria-live="polite"
      className={cn(
        'fixed inset-x-0 bottom-0 z-20 border-t-2 pb-safe transition-transform duration-300',
        ok ? 'border-good/50 bg-[#06231a]' : 'border-bad/50 bg-[#2a0911]',
        open ? 'translate-y-0' : 'pointer-events-none translate-y-full',
      )}
      style={{ transitionTimingFunction: 'var(--ease-drawer)' }}
    >
      {open && (
        <div className="mx-auto flex max-w-xl flex-col gap-3 px-4 pt-4">
          <div className={cn('text-2xl font-black', ok ? 'text-good' : 'text-bad')}>{ok ? pickPraise() : 'Nicht ganz…'}</div>
          <div className="flex items-center gap-3">
            <SpeakButton w={q.w} size="sm" />
            <div className="min-w-0">
              <div className="font-extrabold"><DeWord w={q.w} />{q.w.pl && <span className="font-semibold text-muted-foreground"> · Pl. die {q.w.pl}</span>}</div>
              <div className="text-sm">{q.w.en}</div>
            </div>
          </div>
          <Button size="lg" onClick={onNext} className={cn('chunky h-14 w-full text-lg', ok ? 'bg-good text-black hover:bg-good/90' : 'bg-bad text-white hover:bg-bad/90')}>
            {last ? 'See results' : 'Weiter'} <ArrowRight />
          </Button>
        </div>
      )}
    </div>
  )
}

const PRAISE = ['Richtig!', 'Super!', 'Sehr gut!', 'Toll!', 'Genau!', 'Prima!', 'Klasse!', 'Wunderbar!']
function pickPraise() { return PRAISE[Math.floor(Math.random() * PRAISE.length)] }

function Results({ title, right, total, xp, combo, missed, outOfHearts, onAgain, onBack }: {
  title: string; right: number; total: number; xp: number; combo: number; missed: Word[]; outOfHearts: boolean; onAgain: () => void; onBack: () => void
}) {
  const stars = starsFor(right, total)
  const head = stars === 3 ? 'Ausgezeichnet!' : stars === 2 ? 'Gut gemacht!' : stars === 1 ? 'Nicht schlecht!' : outOfHearts ? 'Out of hearts' : 'Weiter üben!'
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-10 pt-safe">
      <div className="mt-10 flex flex-col items-center text-center">
        <div className="flex gap-2">
          {[0, 1, 2].map((i) => (
            <span key={i} className={cn("pop-in", i === 1 && "-translate-y-3")} style={{ animationDelay: `${150 + i * 140}ms` }}><Star on={i < stars} size="size-16" /></span>
          ))}
        </div>
        <h1 className={cn('mt-5 text-4xl font-black tracking-tight', stars >= 2 && 'rainbow-text')}>{head}</h1>
        <p className="mt-1 font-semibold text-muted-foreground">{title}</p>
      </div>
      <div className="mt-8 grid grid-cols-3 gap-3">
        <Stat label="correct" value={<><CountUp to={right} />/{total}</>} cls="text-das" />
        <Stat label="XP earned" value={<>+<CountUp to={xp} /></>} cls="text-gold" icon={<Zap className="size-5" fill="currentColor" />} />
        <Stat label="best combo" value={<CountUp to={combo} />} cls="text-flame" icon={<Flame className="size-5" fill="currentColor" />} />
      </div>
      {missed.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 font-black">Practise these again</h2>
          <div className="surface divide-y divide-white/5 rounded-2xl">
            {missed.map((w) => (
              <div key={w.id} className="flex items-center gap-3 px-3 py-2.5">
                <SpeakButton w={w} size="sm" />
                <div className="min-w-0 flex-1"><div className="font-extrabold"><DeWord w={w} /></div><Ipa w={w} /></div>
                <div className="text-right text-sm">{w.en}</div>
              </div>
            ))}
          </div>
        </section>
      )}
      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Button size="lg" className="chunky h-14 text-base" onClick={onAgain}><RotateCcw /> Play again</Button>
        <Button size="lg" variant="outline" className="h-14 text-base" onClick={onBack}><Home /> Done</Button>
      </div>
    </div>
  )
}

function Stat({ label, value, cls, icon }: { label: string; value: React.ReactNode; cls: string; icon?: React.ReactNode }) {
  return (
    <div className="surface pop-in rounded-2xl p-3 text-center" style={{ animationDelay: '420ms' }}>
      <div className={cn('flex items-center justify-center gap-1 text-2xl font-black', cls)}>{icon}{value}</div>
      <div className="text-xs font-bold text-muted-foreground">{label}</div>
    </div>
  )
}
