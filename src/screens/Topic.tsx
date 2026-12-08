import { useMemo, useState } from 'react'
import { ArrowLeft, Check, Eye, EyeOff, Layers, ListChecks, Play, Search, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DeWord, IconTile, Ipa, SpeakButton, Stars } from '@/components/bits'
import Flashcards from '@/screens/Flashcards'
import { TOPIC_BY_ID, normalize, type Word } from '@/lib/data'
import { isKnown, setLevel, useStore } from '@/lib/store'
import { go } from '@/App'
import { cn } from '@/lib/utils'

export default function TopicScreen({ id, tab }: { id: string; tab: string }) {
  const t = TOPIC_BY_ID.get(id)!
  const lv = useStore((s) => s.lv)
  const best = useStore((s) => s.best[id] ?? 0)
  const known = t.words.filter((w) => isKnown(lv, w.id)).length
  const Icon = t.icon

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-safe sm:px-6">
      <header className="flex items-center gap-3 py-4">
        <Button variant="ghost" size="icon-lg" aria-label="Back to all topics" onClick={() => go('')}><ArrowLeft className="size-5" /></Button>
        <IconTile icon={Icon} hue={t.hue} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-black tracking-tight">{t.name}</h1>
          <p className="truncate text-sm font-semibold text-muted-foreground">{t.sub}</p>
        </div>
      </header>
      <div className="mb-4 flex items-center gap-3">
        <Progress value={(known / t.words.length) * 100} className="h-2.5 bg-white/10" indicatorClassName="bg-[var(--hue)]" style={{ ['--hue' as string]: t.hue }} />
        <span className="shrink-0 text-sm font-bold text-muted-foreground">{known}/{t.words.length}</span>
      </div>

      <Tabs value={tab} onValueChange={(v) => { location.replace(`#/t/${id}/${v}`); scrollTo({ top: 0 }) }}>
        <TabsList className="sticky top-0 z-20 w-full border border-white/10 bg-[#121217]/90 backdrop-blur-xl">
          <TabsTrigger value="words"><ListChecks /> Words</TabsTrigger>
          <TabsTrigger value="cards"><Layers /> Cards</TabsTrigger>
          <TabsTrigger value="quiz"><Trophy /> Quiz</TabsTrigger>
        </TabsList>
        <TabsContent value="words" className="mt-3"><WordList words={t.words} /></TabsContent>
        <TabsContent value="cards" className="mt-3"><Flashcards words={t.words} /></TabsContent>
        <TabsContent value="quiz" className="mt-3">
          <Card className="surface items-center gap-4 rounded-3xl px-6 text-center">
            <Stars n={best} size="size-9" />
            <div>
              <h2 className="text-2xl font-black tracking-tight">{t.name} quiz</h2>
              <p className="mt-1 text-muted-foreground">
                {Math.min(10, t.words.length)} questions, 3 hearts. Pick the meaning, find the article, listen and spell. Answer in a row for a combo bonus.
              </p>
            </div>
            <Button size="lg" className="chunky w-full max-w-xs" onClick={() => go(`quiz/${id}`)}><Play fill="currentColor" /> Start quiz</Button>
            <p className="text-xs text-muted-foreground">Your weakest words in this topic come first.</p>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function WordList({ words }: { words: Word[] }) {
  const lv = useStore((s) => s.lv)
  const [hide, setHide] = useState(false)
  const [shown, setShown] = useState<Set<string>>(new Set())
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    const n = normalize(q)
    return n ? words.filter((w) => normalize(w.de).includes(n) || w.en.toLowerCase().includes(q.toLowerCase())) : words
  }, [q, words])

  return (
    <div>
      <div className="mb-3 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter this topic" className="pl-9" aria-label="Filter words" />
        </div>
        <Button variant={hide ? 'default' : 'outline'} size="lg" className="h-11" onClick={() => { setHide(!hide); setShown(new Set()) }}>
          {hide ? <EyeOff /> : <Eye />} <span className="hidden min-[420px]:inline">{hide ? 'Test mode' : 'Hide English'}</span>
        </Button>
      </div>
      <div className="surface divide-y divide-white/5 overflow-hidden rounded-2xl">
        {list.map((w) => {
          const k = isKnown(lv, w.id)
          const reveal = !hide || shown.has(w.id)
          return (
            <div
              key={w.id}
              onClick={() => hide && setShown((s) => new Set(s).add(w.id))}
              className={cn('flex items-center gap-3 px-3 py-3', hide && !reveal && 'cursor-pointer')}
            >
              <SpeakButton w={w} size="sm" />
              <div className="min-w-0 flex-[1.2]">
                <div className="font-extrabold leading-snug"><DeWord w={w} /></div>
                {w.pl && <div className="text-xs font-semibold text-muted-foreground">Pl. die {w.pl}</div>}
                <Ipa w={w} className="block truncate" />
              </div>
              <div className="min-w-0 flex-1 text-sm leading-snug">
                {reveal ? <span className="pop-in inline-block">{w.en}</span> : <span className="inline-block rounded-md bg-muted px-2 py-1 text-xs font-bold text-muted-foreground">tap to show</span>}
              </div>
              <button
                aria-label={k ? `Unmark ${w.de}` : `Mark ${w.de} as known`}
                aria-pressed={k}
                onClick={(e) => { e.stopPropagation(); setLevel(w.id, k ? 0 : 5) }}
                className={cn('press grid size-10 shrink-0 place-items-center rounded-full border-2', k ? 'border-das bg-das text-black shadow-[0_0_18px_-4px_var(--das)]' : 'border-white/15 text-transparent hover:text-muted-foreground')}
              >
                <Check className="size-5" strokeWidth={3} />
              </button>
            </div>
          )
        })}
        {list.length === 0 && <p className="p-5 text-muted-foreground">Nothing matches “{q}”.</p>}
      </div>
    </div>
  )
}
