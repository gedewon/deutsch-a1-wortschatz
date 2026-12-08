import { useEffect, useState } from 'react'

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferred: BIPEvent | null = null
const subs = new Set<() => void>()

if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as BIPEvent
    subs.forEach((f) => f())
  })
  addEventListener('appinstalled', () => { deferred = null; subs.forEach((f) => f()) })
}

export function useInstall() {
  const [, force] = useState(0)
  useEffect(() => {
    const f = () => force((n) => n + 1)
    subs.add(f)
    return () => { subs.delete(f) }
  }, [])
  const standalone = typeof window !== 'undefined' &&
    (matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  return {
    canPrompt: !!deferred && !standalone,
    showIosHint: ios && !standalone,
    install: async () => {
      if (!deferred) return
      await deferred.prompt()
      deferred = null
      subs.forEach((f) => f())
    },
  }
}
