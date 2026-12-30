import { useNavigate } from 'react-router'
import { BOOK_THEME_TOPIC, BOOK_THEMES, TOPICS, type Book } from '../lib/content'
import { displayName } from '../lib/format'
import { useStore } from '../lib/useStore'
import { BookCover } from './BookCover'
import { Sheet } from './Sheet'

export function BookSheet({ book, onClose }: { book: Book; onClose: () => void }) {
  const { state, dispatch, child, ask } = useStore()
  const navigate = useNavigate()
  const saved = state.savedBooks.includes(book.id)
  const topic = TOPICS.find((t) => t.key === BOOK_THEME_TOPIC[book.theme])

  return (
    <Sheet label={book.title} onClose={onClose}>
      <div className="flex items-start gap-4">
        <span className="grid h-32 w-24 shrink-0 place-items-center rounded-[4px_12px_12px_4px] shadow-[inset_5px_0_0_rgba(0,0,0,0.12)]"
          style={{ background: book.cover }}>
          <BookCover book={book} className="h-[112px] w-[86px] rounded-[3px]" />
        </span>
        <div className="flex flex-1 flex-col gap-1.5">
          <h2 className="text-xl font-black leading-tight">{book.title}</h2>
          <span className="text-sm font-bold text-muted">by {book.author}</span>
          <span className="self-start rounded-full bg-t3 px-2.5 py-1 text-xs font-black text-accent">
            Ages {book.ages[0]}–{book.ages[1]} · {BOOK_THEMES[book.theme]}
          </span>
        </div>
      </div>
      <div className="mt-4 rounded-2xl bg-soft px-4 py-3.5">
        <p className="text-xs font-black uppercase tracking-wider text-muted">Why we picked it</p>
        <p className="mt-1.5 text-[15px] leading-relaxed">{book.why}</p>
      </div>
      {book.familyNote && (
        <div className="mt-3 rounded-2xl bg-t2 px-4 py-3.5">
          <p className="text-xs font-black uppercase tracking-wider text-muted">Loved at home</p>
          <p className="mt-1.5 text-[15px] italic leading-relaxed">“{book.familyNote}”</p>
        </div>
      )}
      <p className="mt-3 text-sm leading-relaxed text-muted2">
        The CDC recommends reading together: “Nurture their love for books by taking them to the library or bookstore.”
      </p>
      <div className="mt-4 flex gap-2.5">
        <button onClick={() => dispatch({ type: 'toggleList', list: 'savedBooks', id: book.id })} aria-pressed={saved}
          className={`h-[52px] flex-1 rounded-2xl font-extrabold ${saved ? 'border-2 border-brand bg-t3 text-accent' : 'border-[1.5px] border-line'}`}>
          {saved ? 'Saved' : 'Save'}
        </button>
        {topic && (
          <button onClick={() => { onClose(); navigate(`/ask/${ask(topic.starter(displayName(child)))}`) }}
            className="h-[52px] flex-[1.4] rounded-2xl bg-brand font-black text-white">
            Ask about {BOOK_THEMES[book.theme].toLowerCase()}
          </button>
        )}
      </div>
    </Sheet>
  )
}
