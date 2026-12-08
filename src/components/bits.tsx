import { useEffect, useId, useState } from 'react'
import { Turtle, Volume2 } from 'lucide-react'
import { speak } from '@/lib/speech'
import { cn } from '@/lib/utils'
import type { Word } from '@/lib/data'

const artColor = { der: 'text-der', die: 'text-die', das: 'text-das' } as const

/** German word with its article coloured */
export function DeWord({ w, className }: { w: Word; className?: string }) {
  if (!w.a) return <span className={className}>{w.de}</span>
  return (
    <span className={className}>
      <span className={artColor[w.a]}>{w.a}</span>
      {w.de.slice(w.a.length)}
    </span>
  )
}

export function ArticleDot({ a }: { a: Word['a'] }) {
  if (!a) return null
  return <span className={cn('inline-block size-2 rounded-full', { der: 'bg-der', die: 'bg-die', das: 'bg-das' }[a])} />
}

export function SpeakButton({ w, size = 'md', className, slowToo }: { w: Word; size?: 'sm' | 'md' | 'lg'; className?: string; slowToo?: boolean }) {
  const dim = { sm: 'size-10', md: 'size-12', lg: 'size-16' }[size]
  const icon = { sm: 'size-4', md: 'size-5', lg: 'size-7' }[size]
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <button
        type="button"
        aria-label={`Pronounce ${w.say}`}
        onClick={(e) => { e.stopPropagation(); speak(w.say) }}
        className={cn('press inline-grid shrink-0 place-items-center rounded-full bg-der/15 text-der hover:bg-der/25', dim)}
      >
        <Volume2 className={icon} />
      </button>
      {slowToo && (
        <button
          type="button"
          aria-label={`Pronounce ${w.say} slowly`}
          onClick={(e) => { e.stopPropagation(); speak(w.say, { slow: true }) }}
          className={cn('press inline-grid shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground', dim)}
        >
          <Turtle className={icon} />
        </button>
      )}
    </span>
  )
}

export function Ipa({ w, className }: { w: Word; className?: string }) {
  return <span className={cn('ipa text-[13px] text-muted-foreground', className)}>/{w.ipa}/</span>
}

export function Star({ on, size = 'size-4' }: { on: boolean; size?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn(size, on ? 'fill-gold text-gold' : 'fill-muted text-muted')}>
      <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

export function Stars({ n, size = 'size-4' }: { n: number; size?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n} of 3 stars`}>
      {[0, 1, 2].map((i) => <Star key={i} on={i < n} size={size} />)}
    </span>
  )
}

export function Ring({ value, size = 56, stroke = 6, color, children }: { value: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode }) {
  const id = useId().replace(/:/g, '')
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffc53d" />
            <stop offset="55%" stopColor="#ff7a1a" />
            <stop offset="100%" stopColor="#ff5577" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color ?? `url(#${id})`} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0.001, Math.min(1, value)))} style={{ transition: 'stroke-dashoffset 700ms var(--ease-out)' }} />
      </svg>
      <span className="absolute inset-0 grid place-items-center">{children}</span>
    </span>
  )
}

/** topic icon tile with its colour glow */
export function IconTile({ icon: Icon, hue, size = 'size-12', iconSize = 'size-6' }: { icon: React.ElementType; hue: string; size?: string; iconSize?: string }) {
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-2xl', size)}
      style={{ background: `linear-gradient(140deg, ${hue}, color-mix(in oklab, ${hue} 55%, #000))`, boxShadow: `0 8px 22px -10px ${hue}, inset 0 1px 0 rgb(255 255 255 / 0.25)` }}>
      <Icon className={cn(iconSize, 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]')} />
    </span>
  )
}

/** animated number (counts up once when shown) */
export function CountUp({ to, ms = 900 }: { to: number; ms?: number }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(to); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      setV(Math.round(to * (1 - (1 - p) ** 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, ms])
  return <>{v}</>
}
