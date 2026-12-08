import { useMemo, useState } from 'react'
import { BookOpen, ChevronRight, Download, Flame, Lock, RotateCcw, Search, Settings2, Shuffle, Sun, Target, X, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { DeWord, IconTile, Ipa, Ring, SpeakButton, Stars } from '@/components/bits'
import { SECTIONS, TOPIC_BY_ID, WORDS, normalize, wordOfDay } from '@/lib/data'
import { ACHIEVEMENTS } from '@/lib/achievements'
import { isKnown, levelInfo, liveStreak, liveTodayXp, resetProgress, setSettings, useStore } from '@/lib/store'
import { hasGermanVoice, speak } from '@/lib/speech'
import { useInstall } from '@/lib/install'
import { go } from '@/App'
import { cn } from '@/lib/utils'

// stagger the topic tiles only on the first visit of a session (home is seen often)
let firstVisit = true

export default function Home() {
  const s = useStore((x) => x)
  const [q, setQ] = useState('')
  const [stagger] = useState(() => { const f = firstVisit; firstVisit = false; return f })
  const known = WORDS.filter((w) => isKnown(s.lv, w.id)).length
  const { level, into, span } = levelInfo(s.xp)
  const today = liveTodayXp(s)
  const streak = liveStreak(s)
  const goalDone = today >= s.goal

  const results = useMemo(() => {
    const n = normalize(q)
    if (n.length < 2) return []
    return WORDS.filter((w) => normalize(w.de).includes(n) || w.en.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 40)
  }, [q])

  const headline = goalDone ? 'Tagesziel geschafft!' : streak ? `${streak}-day streak. Weiter so!` : today ? 'Guter Start heute!' : 'Hallo! Ready to learn?'

  return (
    <div className="mx-auto max-w-5xl px-4 pb-32 pt-safe sm:px-6 sm:pb-16">
      {/* top bar */}
      <header className="flex items-center justify-between gap-3 py-4">
        <div className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-xl bg-[linear-gradient(135deg,#5b8cff,#9b7bff_50%,#ff5577)] text-base font-black text-white shadow-[0_8px_24px_-10px_#7c7cff]">A1</span>
          <div className="leading-tight">
            <div className="text-lg font-black tracking-tight">Wortschatz</div>
            <div className="text-xs font-semibold text-muted-foreground">Level {level} · {known} words</div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm font-extrabold">
          <span className={cn('flex items-center gap-1 rounded-full border px-3 py-1.5', streak ? 'border-flame/30 bg-flame/10 text-flame' : 'text-muted-foreground')} title="Day streak">
            <Flame className="size-4" fill={streak ? 'currentColor' : 'none'} /> {streak}
          </span>
          <span className="flex items-center gap-1 rounded-full border border-gold/30 bg-gold/10 px-3 py-1.5 text-gold" title="Total XP">
            <Zap className="size-4" fill="currentColor" /> {s.xp}
          </span>
        </div>
      </header>

      {/* today */}
      <section className="aurora rounded-3xl p-4 sm:p-6">
        <div className="flex items-center gap-4 sm:gap-6">
          <Ring value={today / s.goal} size={86} stroke={9}>
            <span className="text-center leading-none">
              <span className="block text-2xl font-black">{today}</span>
              <span className="text-[11px] font-bold text-white/60">/ {s.goal} XP</span>
            </span>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold uppercase tracking-wide text-white/60">Heute</p>
            <h1 className="text-[22px] font-black leading-tight tracking-tight text-balance sm:text-3xl">{headline}</h1>
            <div className="mt-3 flex items-center gap-2">
              <span className="shrink-0 rounded-md bg-white/10 px-1.5 py-0.5 text-xs font-black">Lv {level}</span>
              <Progress value={(into / span) * 100} className="h-2 bg-white/10" indicatorClassName="bg-[linear-gradient(90deg,#5b8cff,#9b7bff,#ff5577)]" />
              <span className="shrink-0 text-xs font-bold text-white/60">{span - into} XP</span>
            </div>
          </div>
        </div>
        <div className="mt-5 hidden gap-2.5 sm:grid sm:grid-cols-3">
          <ActionButton onClick={() => go('quiz/mix')} icon={<Shuffle className="size-5" />} title="Mixed review" sub="15 of your weakest words" cls="bg-white text-black" />
          <ActionButton onClick={() => go('blitz')} icon={<Zap className="size-5" fill="currentColor" />} title="der · die · das Blitz" sub={`60 seconds · best ${s.best.blitz ?? 0}`} cls="bg-[linear-gradient(135deg,#ffc53d,#ff9a1a)] text-black" />
          <ActionButton disabled={!s.miss.length} onClick={() => go('quiz/miss')} icon={<Target className="size-5" />} title="Fix my mistakes" sub={s.miss.length ? `${s.miss.length} words to repeat` : 'No mistakes yet'} cls="bg-white/10 text-white" />
        </div>
      </section>

      <InstallBanner />
      <WordOfDay />
      <Achievements unlocked={s.ach} />

      {/* search */}
      <div className="relative mt-7">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 816 words – Deutsch or English" className="h-12 rounded-2xl border-white/10 bg-card pl-12 pr-11" aria-label="Search all words" />
        {q && (
          <button aria-label="Clear search" onClick={() => setQ('')} className="press absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted">
            <X className="size-4" />
          </button>
        )}
      </div>

      {q.trim().length >= 2 ? (
        <div className="surface mt-3 divide-y divide-white/5 rounded-2xl">
          {results.length === 0 && <p className="p-5 text-muted-foreground">No word found for “{q}”.</p>}
          {results.map((w) => (
            <div key={w.id} className="flex items-center gap-3 px-3 py-2.5">
              <SpeakButton w={w} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="font-bold"><DeWord w={w} /></div>
                <Ipa w={w} />
              </div>
              <div className="min-w-0 flex-1 text-right text-sm">
                <div>{w.en}</div>
                <button onClick={() => go(`t/${w.t}`)} className="text-xs font-bold text-der">{TOPIC_BY_ID.get(w.t)!.name}</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        SECTIONS.map((sec) => (
          <section key={sec.title} className="mt-8">
            <h2 className="mb-3 text-lg font-black tracking-tight">{sec.title}</h2>
            <div className="grid grid-cols-1 gap-2.5 min-[460px]:grid-cols-2 lg:grid-cols-3">
              {sec.ids.map((id, i) => {
                const t = TOPIC_BY_ID.get(id)!
                const k = t.words.filter((w) => isKnown(s.lv, w.id)).length
                const done = k === t.words.length
                return (
                  <button
                    key={id}
                    onClick={() => go(`t/${id}`)}
                    style={stagger ? { animationDelay: `${[0, 40, 70, 95, 115, 130, 145, 160][Math.min(i, 7)]}ms` } : undefined}
                    className={cn('surface press lift flex items-center gap-3 rounded-2xl p-3 text-left', stagger && 'pop-in')}
                  >
                    <IconTile icon={t.icon} hue={t.hue} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <b className="truncate">{t.name}</b>
                        <Stars n={s.best[id] ?? 0} size="size-3.5" />
                      </span>
                      <span className="mt-0.5 block text-xs font-semibold text-muted-foreground">{done ? 'Mastered' : `${k} / ${t.words.length} mastered`}</span>
                      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                        <span className="block h-full rounded-full transition-transform duration-700" style={{ transform: `translateX(-${100 - (k / t.words.length) * 100}%)`, background: t.hue, transitionTimingFunction: 'var(--ease-out)' }} />
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        ))
      )}

      <SettingsCard />

      <p className="mt-8 text-center text-xs text-muted-foreground">
        Words from the official Goethe-Zertifikat A1 / Start Deutsch 1 word list. Topics, meanings and pronunciation hints added for study. Progress is saved on this device.
      </p>
      <BottomBar miss={s.miss.length} />
    </div>
  )
}

function ActionButton({ onClick, icon, title, sub, cls, disabled }: { onClick: () => void; icon: React.ReactNode; title: string; sub: string; cls: string; disabled?: boolean }) {
  return (
    <button disabled={disabled} onClick={onClick} className={cn('chunky flex items-center gap-3 rounded-2xl px-4 py-3 text-left disabled:opacity-40', cls)}>
      {icon}<span><b className="block">{title}</b><span className="text-xs font-semibold opacity-70">{sub}</span></span>
    </button>
  )
}

function WordOfDay() {
  const w = useMemo(() => wordOfDay(), [])
  const [open, setOpen] = useState(false)
  const t = TOPIC_BY_ID.get(w.t)!
  return (
    <section className="surface mt-4 overflow-hidden rounded-3xl">
      <div className="flex items-center gap-2 px-4 pt-4 text-xs font-extrabold uppercase tracking-wide text-gold"><Sun className="size-4" /> Wort des Tages</div>
      <button onClick={() => { setOpen(true); speak(w.say) }} className="press flex w-full items-center gap-4 px-4 pb-4 pt-2 text-left">
        <div className="min-w-0 flex-1">
          <div className="text-[28px] font-black leading-tight tracking-tight"><DeWord w={w} /></div>
          <Ipa w={w} />
          <div className={cn('mt-1 font-semibold transition-[filter,opacity] duration-300', open ? 'opacity-100' : 'opacity-60 blur-[6px]')} aria-hidden={!open}>
            {w.en}{w.pl && <span className="text-muted-foreground"> · Pl. die {w.pl}</span>}
          </div>
          {!open && <div className="mt-1 text-xs font-bold text-muted-foreground">Tap to hear it and see the meaning</div>}
        </div>
        <IconTile icon={t.icon} hue={t.hue} size="size-14" iconSize="size-7" />
      </button>
    </section>
  )
}

function Achievements({ unlocked }: { unlocked: string[] }) {
  return (
    <section className="mt-6">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-lg font-black tracking-tight">Achievements</h2>
        <span className="text-sm font-bold text-muted-foreground">{unlocked.length} / {ACHIEVEMENTS.length}</span>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {[...ACHIEVEMENTS].sort((a, b) => Number(unlocked.includes(b.id)) - Number(unlocked.includes(a.id))).map((a) => {
          const on = unlocked.includes(a.id)
          const Icon = a.icon
          return (
            <div key={a.id} className={cn('surface flex w-[132px] shrink-0 snap-start flex-col items-center gap-2 rounded-2xl p-3 text-center', !on && 'opacity-55')}>
              <span className="grid size-12 place-items-center rounded-2xl"
                style={on ? { background: `linear-gradient(140deg, ${a.color}, color-mix(in oklab, ${a.color} 50%, #000))`, boxShadow: `0 8px 22px -10px ${a.color}` } : { background: 'rgb(255 255 255 / 0.06)' }}>
                {on ? <Icon className="size-6 text-white" /> : <Lock className="size-5 text-muted-foreground" />}
              </span>
              <span className="text-sm font-black leading-tight">{a.title}</span>
              <span className="text-[11px] font-semibold leading-snug text-muted-foreground">{a.desc}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function InstallBanner() {
  const { canPrompt, showIosHint, install } = useInstall()
  const [hide, setHide] = useState(false)
  if (hide || (!canPrompt && !showIosHint)) return null
  return (
    <div className="surface pop-in mt-4 flex items-center gap-3 rounded-2xl p-3.5">
      <Download className="size-5 shrink-0 text-der" />
      <p className="flex-1 text-sm font-semibold">
        {canPrompt ? 'Install the app to learn offline, right from your home screen.' : 'Install on iPhone: tap Share, then “Add to Home Screen”.'}
      </p>
      {canPrompt && <Button size="sm" onClick={install}>Install</Button>}
      <button aria-label="Dismiss" onClick={() => setHide(true)} className="press grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted"><X className="size-4" /></button>
    </div>
  )
}

function SettingsCard() {
  const st = useStore((x) => x.settings)
  const [confirm, setConfirm] = useState(false)
  const voice = hasGermanVoice()
  const row = 'flex min-h-13 items-center justify-between gap-4'
  return (
    <section className="mt-10">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-black tracking-tight"><Settings2 className="size-5" /> Settings</h2>
      <div className="surface divide-y divide-white/5 rounded-2xl px-4">
        <label className={row}><span className="font-semibold">Sound effects</span><Switch checked={st.sound} onCheckedChange={(v) => setSettings({ sound: v })} /></label>
        <label className={row}><span className="font-semibold">Say words automatically</span><Switch checked={st.autoplay} onCheckedChange={(v) => setSettings({ autoplay: v })} /></label>
        <label className={row}><span className="font-semibold">Slow pronunciation</span><Switch checked={st.slow} onCheckedChange={(v) => setSettings({ slow: v })} /></label>
        {!voice && <p className="py-3 text-sm text-bad">No German voice found on this device. Add one in your system’s text-to-speech settings to hear the words.</p>}
        <div className={row}>
          <span className="font-semibold">Reset all progress</span>
          {confirm ? (
            <span className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
              <Button size="sm" variant="destructive" onClick={() => { resetProgress(); setConfirm(false) }}><RotateCcw /> Reset</Button>
            </span>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setConfirm(true)}>Reset… <ChevronRight /></Button>
          )}
        </div>
      </div>
    </section>
  )
}

function BottomBar({ miss }: { miss: number }) {
  const item = 'press flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-extrabold'
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-black/75 px-2 pt-1.5 pb-safe backdrop-blur-xl sm:hidden" aria-label="Quick practice">
      <div className="mx-auto flex max-w-md gap-1">
        <button className={cn(item, 'text-white')} onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}><BookOpen className="size-6" />Topics</button>
        <button className={cn(item, 'text-der')} onClick={() => go('quiz/mix')}><Shuffle className="size-6" />Review</button>
        <button className={cn(item, 'text-gold')} onClick={() => go('blitz')}><Zap className="size-6" fill="currentColor" />Blitz</button>
        <button className={cn(item, 'relative text-die disabled:opacity-35')} disabled={!miss} onClick={() => go('quiz/miss')}>
          <Target className="size-6" />Mistakes
          {miss > 0 && <span className="absolute right-[20%] top-1 min-w-5 rounded-full bg-die px-1 text-center text-[10px] leading-5 text-white">{miss}</span>}
        </button>
      </div>
    </nav>
  )
}
