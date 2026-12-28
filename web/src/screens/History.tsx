import { useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '../components/Icon'
import { Illustration } from '../components/Illustration'
import { relativeTime } from '../lib/format'
import { type Thread } from '../lib/store'
import { useStore } from '../lib/useStore'

function summary(thread: Thread, childName: string): string {
  const first = thread.turns.find((t) => t.response)?.response
  const n = thread.turns.length
  const more = n > 1 ? ` · ${n} questions` : ''
  if (!first) return `${childName} · no answer yet`
  if (first.category === 'emergency') return `${childName} · emergency numbers shown${more}`
  if (first.category === 'professional_concern') return `${childName} · prepared for the doctor${more}`
  return `${childName}${more}`
}

export function History() {
  const { state } = useStore()
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const threads = [...state.threads]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .filter((t) => !q || t.title.toLowerCase().includes(q) || t.turns.some((turn) => turn.question.toLowerCase().includes(q)))
  const nameOf = (id: string) => state.children.find((c) => c.id === id)?.name || 'Your child'

  return (
    <main className="flex flex-col px-5 pb-6 pt-5">
      <h1 className="text-[28px] font-black">Your conversations</h1>
      <p className="mt-1.5 text-sm leading-snug text-muted">Saved on this device only. Delete any of them at any time.</p>
      <div className="mt-3.5 flex h-[110px] shrink-0 items-center justify-center overflow-hidden rounded-[22px] bg-t3">
        <Illustration name="history" className="h-[110px] w-[150px]" />
      </div>

      {state.threads.length > 0 && (
        <div className="mt-4 flex h-[50px] items-center gap-2.5 rounded-2xl border-[1.5px] border-line bg-card px-4 text-muted focus-within:border-brand">
          <Icon name="search" size={18} />
          <label htmlFor="search" className="sr-only">Search conversations</label>
          <input id="search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted" />
        </div>
      )}

      <div className="mt-4 flex flex-col gap-2.5">
        {threads.map((t) => (
          <Link key={t.id} to={`/ask/${t.id}`} className="flex min-h-[78px] items-center gap-3 rounded-[20px] bg-card px-3.5 py-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-soft">
              <Illustration name={`t_${t.topic ?? 'other'}`} className="size-10" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="line-clamp-2 font-extrabold leading-snug">{t.title}</span>
              <span className="text-[13px] text-muted">{summary(t, nameOf(t.childId))}</span>
            </span>
            <span className="self-start pt-0.5 text-xs font-bold text-muted">{relativeTime(t.updatedAt)}</span>
          </Link>
        ))}
      </div>

      {state.threads.length === 0 && (
        <div className="mt-6 flex flex-col items-center text-center">
          <Illustration name="empty" className="h-[120px] w-40" />
          <p className="mt-1 text-[15px] text-muted">No conversations yet.</p>
          <Link to="/" className="mt-3 flex h-11 items-center rounded-[14px] bg-brand px-5 font-extrabold text-white">Ask your first question</Link>
        </div>
      )}
      {state.threads.length > 0 && threads.length === 0 && (
        <p className="mt-6 text-center text-[15px] text-muted">Nothing matches “{query}”.</p>
      )}
    </main>
  )
}
