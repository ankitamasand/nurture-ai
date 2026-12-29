import { useEffect, useState } from 'react'
import type { TopicKey } from '../lib/content'
import { factsFor } from '../lib/facts'
import { Illustration } from './Illustration'

interface Props {
  age?: number
  topic: TopicKey | null
}

// While the answer loads, show a "Did you know?" fact from the same CDC / AAP pages the answers come from,
// matched to the child's age and, when we can tell, the question's topic. One fact per answer, no rotating.
export function ThinkingCard({ age, topic }: Props) {
  const [fact] = useState(() => factsFor(age, topic)[0])
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 20_000)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="animate-rise flex w-[92%] flex-col gap-3 self-start rounded-[22px_22px_22px_6px] bg-card p-4 shadow-card">
      {/* Only this line is announced to screen readers */}
      <span role="status" className="flex items-center gap-2 font-black">
        <span className="size-4 animate-spin rounded-full border-[3px] border-brand border-r-[#DCD6FA]" aria-hidden="true" />
        {slow ? 'Still working on it…' : 'Finding your answer…'}
      </span>

      {fact && (
        <div className="flex items-start gap-3 rounded-2xl bg-hero p-3">
          <span className="grid size-12 shrink-0 place-items-center">
            <Illustration name="history" className="h-10 w-12" />
          </span>
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand">Did you know?</span>
            <p className="text-[14px] font-semibold leading-snug">{fact.text}</p>
            <span className="text-[12px] text-muted">From the {fact.pub}</span>
          </div>
        </div>
      )}
    </div>
  )
}
