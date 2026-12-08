import { useMemo, useState } from 'react'
import { BookOpen, Download, Flame, RotateCcw, Search, Shuffle, Sparkles, Target, Trophy, X, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { DeWord, Ipa, Ring, SpeakButton, Stars } from '@/components/bits'
import { SECTIONS, TOPIC_BY_ID, WORDS, normalize } from '@/lib/data'
import { isKnown, levelInfo, liveStreak, liveTodayXp, resetProgress, setSettings, useStore } from '@/lib/store'
import { hasGermanVoice } from '@/lib/speech'
import { useInstall } from '@/lib/install'
import { go } from '@/App'
import { cn } from '@/lib/utils'

export default function Home() {
  const s = useStore((x) => x)
  const [q, setQ] = useState('')
  const known = WORDS.filter((w) => isKnown(s.lv, w.id)).length
  const { level, into, span } = levelInfo(s.xp)
  const today = liveTodayXp(s)
  const streak = liveStreak(s)

  const results = useMemo(() => {
    const n = normalize(q)
    if (n.length < 2) return []
    return WORDS.filter((w) => normalize(w.de).includes(n) || w.en.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 40)
  }, [q])

  return (
    <div className="mx-auto max-w-5xl px-4 pb-32 pt-safe sm:px-6 sm:pb-16">
      {/* top bar */}
      <header className="flex items-center justify-between gap-3 py-4">
        <div className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-xl bg-primary text-lg font-black text-primary-foreground">A1</span>
          <div className="leading-tight">
            <div className="text-lg font-black tracking-tight">Wortschatz</div>
            <div className="text-xs font-semibold text-muted-foreground">Goethe A1 Wortliste</div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm font-extrabold">
          <span className={cn('flex items-center gap-1 rounded-full bg-card px-3 py-1.5 border', streak ? 'text-flame' : 'text-muted-foreground')} title="Day streak">
            <Flame className="size-4" fill={streak ? 'currentColor' : 'none'} /> {streak}
          </span>
          <span className="flex items-center gap-1 rounded-full border bg-card px-3 py-1.5 text-gold" title="Total XP">
            <Zap className="size-4" fill="currentColor" /> {s.xp}
          </span>
        </div>
      </header>

      {/* today */}
      <Card className="gap-5 overflow-hidden border-0 bg-primary p-4 text-primary-foreground sm:p-6">
        <div className="flex items-center gap-4 sm:gap-5">
          <Ring value={today / s.goal} size={76} stroke={8} color="var(--gold)">
            <span className="text-center leading-none">
              <span className="block text-xl font-black">{today}</span>
              <span className="text-[11px] font-bold opacity-80">/ {s.goal} XP</span>
            </span>
          </Ring>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-black leading-tight tracking-tight text-balance sm:text-3xl">
              {today >= s.goal ? 'Daily goal done. Super!' : streak ? `Keep your ${streak}-day streak going` : 'Guten Tag! Ready to learn?'}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold opacity-90">
              <span>Level {level}</span>
              <span>{known} of {WORDS.length} words mastered</span>
            </div>
            <Progress value={(into / span) * 100} className="mt-3 h-2.5 bg-white/25" indicatorClassName="bg-gold" />
          </div>
        </div>
        <div className="hidden gap-2.5 sm:grid sm:grid-cols-3">
          <button onClick={() => go('quiz/mix')} className="chunky press flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-left text-primary">
            <Shuffle className="size-5" /><span><b className="block">Mixed review</b><span className="text-xs font-semibold opacity-80">15 of your weakest words</span></span>
          </button>
          <button onClick={() => go('blitz')} className="chunky press flex items-center gap-3 rounded-xl bg-gold px-4 py-3 text-left text-[#2b1d00]">
            <Zap className="size-5" fill="currentColor" /><span><b className="block">der · die · das Blitz</b><span className="text-xs font-semibold opacity-80">60 seconds · best {s.best.blitz ?? 0}</span></span>
          </button>
          <button disabled={!s.miss.length} onClick={() => go('quiz/miss')} className="chunky press flex items-center gap-3 rounded-xl bg-white/15 px-4 py-3 text-left text-white disabled:opacity-50">
            <Target className="size-5" /><span><b className="block">Fix my mistakes</b><span className="text-xs font-semibold opacity-80">{s.miss.length ? `${s.miss.length} words to repeat` : 'No mistakes yet'}</span></span>
          </button>
        </div>
      </Card>

      <InstallBanner />

      {/* search */}
      <div className="relative mt-6">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search all 816 words – Deutsch or English" className="h-12 pl-11 pr-11" aria-label="Search all words" />
        {q && (
          <button aria-label="Clear search" onClick={() => setQ('')} className="press absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted">
            <X className="size-4" />
          </button>
        )}
      </div>

      {q.trim().length >= 2 ? (
        <div className="mt-3 divide-y rounded-xl border bg-card">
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
                <button onClick={() => go(`t/${w.t}`)} className="text-xs font-bold text-primary">{TOPIC_BY_ID.get(w.t)!.name}</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        SECTIONS.map((sec) => (
          <section key={sec.title} className="mt-8">
            <h2 className="mb-3 text-lg font-black tracking-tight">{sec.title}</h2>
            <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 lg:grid-cols-3">
              {sec.ids.map((id, i) => {
                const t = TOPIC_BY_ID.get(id)!
                const k = t.words.filter((w) => isKnown(s.lv, w.id)).length
                const Icon = t.icon
                return (
                  <button
                    key={id}
                    onClick={() => go(`t/${id}`)}
                    style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}
                    className="pop-in press lift flex items-center gap-3 rounded-xl border bg-card p-3.5 text-left shadow-xs hover:border-foreground/20"
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-xl text-white" style={{ background: t.hue }}>
                      <Icon className="size-6" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <b className="truncate">{t.name}</b>
                        <Stars n={s.best[id] ?? 0} size="size-3.5" />
                      </span>
                      <span className="mt-0.5 block text-xs font-semibold text-muted-foreground">{k} / {t.words.length} mastered</span>
                      <Progress value={(k / t.words.length) * 100} className="mt-2 h-1.5 bg-muted" indicatorClassName="bg-das" />
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        ))
      )}

      <SettingsCard />
      <BottomBar miss={s.miss.length} />

      <p className="mt-8 text-center text-xs text-muted-foreground">
        Words from the official Goethe-Zertifikat A1 / Start Deutsch 1 word list. Topics, meanings and pronunciation hints added for study. Progress is saved on this device.
      </p>
    </div>
  )
}

function InstallBanner() {
  const { canPrompt, showIosHint, install } = useInstall()
  const [hide, setHide] = useState(false)
  if (hide || (!canPrompt && !showIosHint)) return null
  return (
    <div className="pop-in mt-4 flex items-center gap-3 rounded-xl border bg-card p-3.5">
      <Download className="size-5 shrink-0 text-primary" />
      <p className="flex-1 text-sm font-semibold">
        {canPrompt ? 'Install the app to learn offline, right from your home screen.' : 'Install on iPhone: tap Share, then “Add to Home Screen”.'}
      </p>
      {canPrompt && <Button size="sm" onClick={install}>Install</Button>}
      <button aria-label="Dismiss" onClick={() => setHide(true)} className="press grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"><X className="size-4" /></button>
    </div>
  )
}

function SettingsCard() {
  const st = useStore((x) => x.settings)
  const [confirm, setConfirm] = useState(false)
  const voice = hasGermanVoice()
  const row = 'flex min-h-12 items-center justify-between gap-4'
  return (
    <section className="mt-10">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-black tracking-tight"><Sparkles className="size-5" /> Settings</h2>
      <Card className="gap-1 px-5 py-3">
        <label className={row}><span className="font-semibold">Sound effects</span><Switch checked={st.sound} onCheckedChange={(v) => setSettings({ sound: v })} /></label>
        <label className={row}><span className="font-semibold">Say words automatically</span><Switch checked={st.autoplay} onCheckedChange={(v) => setSettings({ autoplay: v })} /></label>
        <label className={row}><span className="font-semibold">Slow pronunciation</span><Switch checked={st.slow} onCheckedChange={(v) => setSettings({ slow: v })} /></label>
        {!voice && <p className="pb-2 text-sm text-bad">No German voice found on this device. Add one in your system’s text-to-speech settings to hear the words.</p>}
        <div className={cn(row, 'border-t pt-2')}>
          <span className="font-semibold">Reset all progress</span>
          {confirm ? (
            <span className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
              <Button size="sm" variant="destructive" onClick={() => { resetProgress(); setConfirm(false) }}><RotateCcw /> Reset</Button>
            </span>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setConfirm(true)}><Trophy /> Reset…</Button>
          )}
        </div>
      </Card>
    </section>
  )
}

function BottomBar({ miss }: { miss: number }) {
  const item = 'press flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold'
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/90 px-2 pt-1.5 pb-safe backdrop-blur-md sm:hidden" aria-label="Quick practice">
      <div className="mx-auto flex max-w-md gap-1">
        <button className={cn(item, 'text-primary')} onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}><BookOpen className="size-6" />Topics</button>
        <button className={cn(item, 'text-foreground')} onClick={() => go('quiz/mix')}><Shuffle className="size-6" />Review</button>
        <button className={cn(item, 'text-gold')} onClick={() => go('blitz')}><Zap className="size-6" fill="currentColor" />Blitz</button>
        <button className={cn(item, 'relative text-foreground disabled:opacity-40')} disabled={!miss} onClick={() => go('quiz/miss')}>
          <Target className="size-6" />Mistakes
          {miss > 0 && <span className="absolute right-[22%] top-1 min-w-5 rounded-full bg-die px-1 text-center text-[10px] leading-5 text-white">{miss}</span>}
        </button>
      </div>
    </nav>
  )
}
