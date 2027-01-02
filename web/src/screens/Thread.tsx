import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import type { Source } from '../api/client'
import { AnswerCard } from '../components/AnswerCard'
import { AskBox } from '../components/AskBox'
import { BackButton } from '../components/BackButton'
import { BookSheet } from '../components/BookSheet'
import { ConcernCard } from '../components/ConcernCard'
import { EmergencyScreen } from '../components/EmergencyScreen'
import { Icon } from '../components/Icon'
import { SourceSheet } from '../components/SourceSheet'
import { ThinkingCard } from '../components/ThinkingCard'
import { VoiceSheet } from '../components/VoiceSheet'
import { TOPICS, type Book } from '../lib/content'
import { fullPublisher, shortPublisher, splitExcerpt } from '../lib/parseAnswer'
import { capitalise, displayName, pronouns } from '../lib/format'
import { type Turn } from '../lib/store'
import { useStore } from '../lib/useStore'

export function Thread() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { state, dispatch, ask, retry } = useStore()
  const [source, setSource] = useState<Source | null>(null)
  const [book, setBook] = useState<Book | null>(null)
  const [voice, setVoice] = useState(false)
  const [forcedEmergency, setForcedEmergency] = useState<string | null>(null)
  const end = useRef<HTMLDivElement>(null)

  const thread = state.threads.find((t) => t.id === id)
  const child = state.children.find((c) => c.id === thread?.childId) ?? null
  const turnsKey = thread?.turns.map((t) => t.status).join()

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [turnsKey])

  if (!thread) return <Navigate to="/history" replace />

  const name = displayName(child)
  const last = thread.turns[thread.turns.length - 1]
  const busy = last?.status === 'loading'
  const emergencyTurn = thread.turns.find((t) => t.response?.category === 'emergency' && !t.emergencyDismissed)
  const emergencyQuestion = forcedEmergency ?? emergencyTurn?.question
  const update = (turn: Turn, patch: Partial<Turn>) => dispatch({ type: 'updateTurn', threadId: thread.id, turnId: turn.id, patch })

  function deleteConversation() {
    if (!window.confirm('Delete this conversation?')) return
    dispatch({ type: 'deleteThread', id: thread!.id })
    navigate('/history', { replace: true })
  }

  // "Ask next": the coach's own follow-up questions when it sent usable ones, otherwise two topic starters
  const asked = new Set(thread.turns.map((t) => t.question.trim().toLowerCase()))
  const fromCoach = [...new Set((last?.response?.answer_parts?.follow_ups ?? []).map((q) => q.trim()))]
    .filter((q) => q.length > 3 && q.length <= 100 && !asked.has(q.toLowerCase()))
    .slice(0, 2)
  const suggestions = fromCoach.length
    ? fromCoach
    : TOPICS.filter((t) => t.key !== thread.topic).slice(0, 2).map((t) => t.starter(name))

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 flex h-[66px] shrink-0 items-center gap-2 border-b border-line bg-card pl-2 pr-2">
        <BackButton fallback="/" className="hover:bg-soft" />
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="truncate font-black">{thread.title}</h1>
          <span className="text-[13px] text-muted">About {capitalise(name)}, {child?.age} years</span>
        </div>
        <button onClick={deleteConversation} aria-label="Delete conversation" className="grid size-11 place-items-center rounded-2xl text-muted hover:bg-soft">
          <Icon name="trash" />
        </button>
      </header>

      <main className="flex flex-1 flex-col gap-3.5 px-4 py-[18px]" aria-live="polite">
        {thread.turns.map((turn, i) => {
          const isLast = i === thread.turns.length - 1
          const category = turn.response?.category
          return (
            <div key={turn.id} className="flex flex-col gap-3.5">
              <div className="max-w-[82%] self-end rounded-[22px_22px_6px_22px] bg-brand px-4 py-3 text-[15px] font-semibold leading-snug text-white">
                {turn.question}
              </div>

              {turn.status === 'loading' && <ThinkingCard age={child?.age} topic={thread.topic} />}

              {turn.status === 'error' && (
                <div className="animate-rise flex flex-col items-start gap-2 rounded-[22px_22px_22px_6px] bg-card p-4">
                  <p className="font-extrabold">{turn.error}</p>
                  <button onClick={() => retry(thread.id, turn.id)}
                    className="flex h-11 items-center gap-2 rounded-[14px] bg-brand px-4 font-extrabold text-white">
                    <Icon name="refresh" size={18} /> Try again
                  </button>
                </div>
              )}

              {category === 'general' && turn.response && (
                <AnswerCard
                  response={turn.response}
                  topic={thread.topic}
                  feedback={turn.feedback}
                  onFeedback={(f) => update(turn, { feedback: f })}
                  onOpenSource={setSource}
                  onOpenBook={setBook}
                  showRelated={isLast}
                />
              )}

              {category === 'off_topic' && turn.response && (
                <div className="animate-rise flex flex-col gap-3 rounded-[22px_22px_22px_6px] bg-card p-4 shadow-card">
                  <p className="text-[15px] leading-relaxed">{turn.response.answer}</p>
                  {isLast && (
                    <div className="flex flex-col gap-2">
                      <p className="text-[13px] font-extrabold text-muted">For example</p>
                      {TOPICS.slice(0, 3).map((t) => (
                        <button key={t.key} onClick={() => ask(t.starter(name), thread.id)}
                          className="min-h-11 self-start rounded-full border-[1.5px] border-line bg-card px-4 py-2.5 text-left text-sm font-bold text-accent hover:border-brand">
                          {t.starter(name)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {category === 'professional_concern' && (
                <ConcernCard childName={capitalise(name)} pronoun={pronouns(child?.gender ?? 'none').s}
                  onEmergency={() => setForcedEmergency(turn.question)} />
              )}

              {category === 'emergency' && (
                <div className="animate-rise flex flex-col gap-1 rounded-[22px_22px_22px_6px] border border-[#F6C9C4] bg-[#FEF3F2] px-4 py-3.5">
                  <span className="font-extrabold text-[#912018]">This looked like a possible emergency, so Nurture showed emergency numbers.</span>
                  <button onClick={() => update(turn, { emergencyDismissed: false })}
                    className="min-h-11 self-start text-sm font-extrabold text-danger underline">
                    Show emergency numbers again
                  </button>
                </div>
              )}

              {isLast && category === 'general' && (
                <div className="flex flex-col gap-2">
                  <p className="ml-1 mt-1.5 text-[13px] font-extrabold text-muted">Ask next</p>
                  {suggestions.map((q) => (
                    <button key={q} onClick={() => ask(q, thread.id)}
                      className="min-h-11 self-start rounded-full border-[1.5px] border-line bg-card px-4 py-2.5 text-left text-sm font-bold text-accent hover:border-brand">
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}
        <div ref={end} />
      </main>

      <footer className="sticky bottom-0 z-20 flex flex-col gap-1.5 border-t border-line bg-card px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-2.5">
        <AskBox id="thread-ask" variant="bar" disabled={busy} placeholder={busy ? 'Nurture is answering…' : 'Ask a follow-up…'}
          onAsk={(q) => ask(q, thread.id)} onVoice={() => setVoice(true)} />
        <p className="text-center text-xs text-muted">General guidance, not medical advice.</p>
      </footer>

      {source && (
        <SourceSheet onClose={() => setSource(null)}
          source={{
            pub: shortPublisher(source.publisher),
            publisher: fullPublisher(source.publisher),
            title: source.title,
            url: source.url,
            section: splitExcerpt(source.excerpt).section,
            excerpt: splitExcerpt(source.excerpt).text,
          }} />
      )}
      {book && <BookSheet book={book} onClose={() => setBook(null)} />}
      {voice && <VoiceSheet onClose={() => setVoice(false)} onAsk={(q) => { setVoice(false); ask(q, thread.id) }} />}
      {emergencyQuestion && (
        <EmergencyScreen question={emergencyQuestion} number={state.emergencyNumber} childName={name}
          onBack={() => {
            setForcedEmergency(null)
            if (emergencyTurn) update(emergencyTurn, { emergencyDismissed: true })
          }} />
      )}
    </div>
  )
}
