import { useEffect, useState } from 'react'
import Home from '@/screens/Home'
import TopicScreen from '@/screens/Topic'
import Quiz from '@/screens/Quiz'
import Blitz from '@/screens/Blitz'
import Celebrations from '@/components/Celebrations'
import { TOPIC_BY_ID } from '@/lib/data'

function useHash() {
  const [hash, setHash] = useState(() => location.hash)
  useEffect(() => {
    const on = () => setHash(location.hash)
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean)
}

// eslint-disable-next-line react-refresh/only-export-components
export function go(path: string) {
  location.hash = '/' + path
}

function Screen({ parts }: { parts: string[] }) {
  const [a, b, c] = parts
  if (a === 't' && b && TOPIC_BY_ID.has(b)) return <TopicScreen key={b} id={b} tab={c ?? 'words'} />
  if (a === 'quiz' && b && (TOPIC_BY_ID.has(b) || b === 'mix' || b === 'miss')) return <Quiz key={parts.join('/')} mode={b} />
  if (a === 'blitz') return <Blitz />
  return <Home />
}

export default function App() {
  const parts = useHash()
  const [a, b] = parts
  useEffect(() => { window.scrollTo({ top: 0 }) }, [a, b])
  return (
    <>
      <Screen parts={parts} />
      <Celebrations />
    </>
  )
}
