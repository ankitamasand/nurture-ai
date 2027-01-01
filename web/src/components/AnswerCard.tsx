import { useMemo } from 'react'
import { Link } from 'react-router'
import type { ChatResponse, Source } from '../api/client'
import { ACTIVITIES, ACTIVITY_CATEGORIES, BOOKS, TOPICS, type Book, type TopicKey } from '../lib/content'
import { parseAnswer, shortPublisher, toParsed } from '../lib/parseAnswer'
import type { Feedback } from '../lib/store'
import { BookCover } from './BookCover'
import { Icon } from './Icon'
import { Illustration } from './Illustration'
import { SourceChip } from './SourceChip'

const REASONS = ['Too general', 'Not right for this age', 'Hard to follow', 'Didn’t answer my question']

interface Props {
  response: ChatResponse
  topic: TopicKey | null
  feedback?: Feedback
  onFeedback: (f: Feedback) => void
  onOpenSource: (source: Source) => void
  onOpenBook: (book: Book) => void
  showRelated: boolean
}

export function AnswerCard({ response, topic, feedback, onFeedback, onOpenSource, onOpenBook, showRelated }: Props) {
  const parsed = useMemo(
    () => (response.answer_parts ? toParsed(response.answer_parts) : parseAnswer(response.answer)),
    [response.answer_parts, response.answer],
  )
  const byId = useMemo(() => new Map(response.sources.map((s) => [s.id, s])), [response.sources])
  const meta = TOPICS.find((t) => t.key === topic)
  const publishers = [...new Set(response.sources.map((s) => shortPublisher(s.publisher)))]
  const structured = parsed.points.length > 0 || parsed.ideas.length > 0

  // Activities the coach's tool picked; unknown ids (e.g. an older app build) are skipped
  const picked = (response.activity_ids ?? []).map((id) => ACTIVITIES.find((a) => a.id === id)).filter((a) => a !== undefined)
  // Replies with activity_ids (even an empty list) come from the coach's tool, which decides whether
  // activities fit. The keyword topic guess is only for older saved replies from before the tool.
  // Books follow the same rule until they have their own tool: a keyword match is too loose
  const legacy = response.activity_ids === undefined
  // Books the recommend_books tool picked, from the curated shelf (books.json)
  const pickedBooks = (response.book_ids ?? []).map((id) => BOOKS.find((b) => b.id === id)).filter((b) => b !== undefined)
  const activity = legacy && topic ? ACTIVITIES.find((a) => a.topics.includes(topic)) : undefined
  const book = legacy && topic ? BOOKS.find((b) => b.topics.includes(topic)) : undefined

  return (
    <div className="animate-rise flex flex-col gap-3 rounded-[22px_22px_22px_6px] bg-card p-4 shadow-card">
      <div className="flex items-center gap-2.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-soft">
          <Illustration name={`t_${topic ?? 'other'}`} className="size-[38px]" />
        </span>
        <span className="font-black">{meta?.title ?? 'Here’s what I found'}</span>
      </div>

      {parsed.intro && <p className="text-[15px] leading-relaxed">{parsed.intro}</p>}
      {!structured && !parsed.intro && <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{response.answer}</p>}

      {parsed.points.length > 0 && (
        <>
          <p className="mt-0.5 text-xs font-black uppercase tracking-wider text-muted">Try this</p>
          <ol className="flex flex-col gap-2.5">
            {parsed.points.map((point, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-t3 text-[13px] font-black text-accent">{i + 1}</span>
                <p className="text-[15px] leading-relaxed">
                  {point.text}
                  {point.sourceIds.map((id) => {
                    const s = byId.get(id)
                    return s ? (
                      <SourceChip key={id} label={shortPublisher(s.publisher)} ariaLabel={`Source: ${s.title}, ${s.publisher}`} onClick={() => onOpenSource(s)} />
                    ) : null
                  })}
                </p>
              </li>
            ))}
          </ol>
        </>
      )}

      {parsed.ideas.length > 0 && (
        <div className="rounded-2xl bg-soft px-3.5 py-3">
          <p className="text-xs font-black uppercase tracking-wider text-muted">More ideas</p>
          <p className="mt-0.5 text-xs text-muted">General suggestions, not from a source</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {parsed.ideas.map((idea, i) => (
              <li key={i} className="flex gap-2 text-sm leading-relaxed"><span className="font-black text-brand">·</span>{idea}</li>
            ))}
          </ul>
        </div>
      )}

      {parsed.limits && <p className="text-sm italic leading-relaxed text-muted">{parsed.limits}</p>}

      {picked.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-black uppercase tracking-wider text-muted">Activities to try</p>
          {picked.map((a) => (
            <Link key={a.id} to={`/activity/${a.id}`} className="flex items-center gap-3 rounded-2xl bg-soft p-2 pr-3">
              <span className={`grid h-[68px] w-[90px] shrink-0 place-items-center overflow-hidden rounded-xl ${ACTIVITY_CATEGORIES[a.cat].tint}`}>
                <Illustration name={a.id} className="h-[68px] w-[90px]" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-black leading-snug">{a.title}</span>
                <span className="text-xs font-extrabold text-muted">{a.mins} min · {a.place}</span>
              </span>
              <Icon name="chevronRight" size={18} className="shrink-0 text-muted" />
            </Link>
          ))}
        </div>
      )}

      {pickedBooks.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-black uppercase tracking-wider text-muted">Books to read together</p>
          {pickedBooks.map((b) => (
            <button key={b.id} onClick={() => onOpenBook(b)} className="flex items-center gap-3 rounded-2xl bg-soft p-2 pr-3 text-left">
              <span className="grid h-[68px] w-[52px] shrink-0 place-items-center rounded-[3px_8px_8px_3px]" style={{ background: b.cover }}>
                <BookCover book={b} className="h-[62px] w-[46px] rounded-[2px]" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-black leading-snug">{b.title}</span>
                <span className="text-xs font-extrabold text-muted">by {b.author} · ages {b.ages[0]}–{b.ages[1]}</span>
              </span>
              <Icon name="chevronRight" size={18} className="shrink-0 text-muted" />
            </button>
          ))}
        </div>
      )}

      {showRelated && (activity || book) && (
        <div className="flex flex-col gap-2 pt-1">
          <p className="text-xs font-black uppercase tracking-wider text-muted">Also helpful</p>
          {activity && (
            <Link to={`/activity/${activity.id}`} className="flex min-h-[52px] items-center gap-2.5 rounded-2xl bg-soft px-3 py-2">
              <span className="grid h-[46px] w-[60px] shrink-0 place-items-center overflow-hidden rounded-xl bg-t2">
                <Illustration name={activity.id} className="h-[46px] w-[60px]" />
              </span>
              <span className="flex flex-col"><span className="text-xs font-extrabold text-muted">Activity · {activity.mins} min</span><span className="text-sm font-black">{activity.title}</span></span>
            </Link>
          )}
          {book && (
            <button onClick={() => onOpenBook(book)} className="flex min-h-[52px] items-center gap-2.5 rounded-2xl bg-soft px-3 py-2 text-left">
              <span className="mx-2.5 grid h-[46px] w-10 shrink-0 place-items-center rounded-[3px_8px_8px_3px]" style={{ background: book.cover }}>
                <BookCover book={book} className="h-[42px] w-8 rounded-[2px]" />
              </span>
              <span className="flex flex-col"><span className="text-xs font-extrabold text-muted">Book · by {book.author}</span><span className="text-sm font-black">{book.title}</span></span>
            </button>
          )}
        </div>
      )}

      <div className="flex items-center gap-1 border-t border-line pt-2.5">
        <span className="flex-1 text-[13px] text-muted">
          {publishers.length
            ? `From ${publishers.join(' and ')} guidance${parsed.points.some((p) => !p.sourceIds.length) ? ', plus general tips' : ''}`
            : parsed.points.length ? 'General parenting guidance' : 'No trusted source covered this'}
        </span>
        {!feedback && (
          <>
            <button onClick={() => onFeedback('up')} aria-label="Helpful" className="grid size-11 place-items-center rounded-[14px] text-muted hover:bg-soft">
              <Icon name="thumb" size={19} strokeWidth={2} />
            </button>
            <button onClick={() => onFeedback('down')} aria-label="Not helpful" className="grid size-11 place-items-center rounded-[14px] text-muted hover:bg-soft">
              <Icon name="thumb" size={19} strokeWidth={2} className="rotate-180" />
            </button>
          </>
        )}
        {feedback === 'up' && <span className="px-1 py-3 text-[13px] font-extrabold text-accent">Glad it helped</span>}
        {feedback === 'done' && <span className="px-1 py-3 text-[13px] font-extrabold text-accent">Thanks, noted</span>}
      </div>
      {feedback === 'down' && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-extrabold">What was missing?</p>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button key={r} onClick={() => onFeedback('done')} className="h-10 rounded-full border-[1.5px] border-line px-3.5 text-[13px] font-bold hover:border-brand">{r}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
