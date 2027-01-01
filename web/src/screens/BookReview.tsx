import { useEffect, useMemo, useState } from 'react'
import { BOOK_THEMES, TOPICS, type BookTheme, type TopicKey } from '../lib/content'

/**
 * Dev-only: review the LLM's draft labels and approve books onto the shelf.
 * Reads data/book_classified.json (+ candidates for page counts) through the
 * Vite plugin in vite.config.ts, and writes content/curated/books.json.
 * Work in progress is kept in localStorage, so a reload loses nothing.
 */

type Status = 'pending' | 'approved' | 'rejected'

interface Classified {
  olid: string
  title: string
  authors: string[]
  year?: number
  cover_id?: number
  isbn?: string
  editions?: number
  subjects?: string[]
  seed: string
  description?: string | null
  themes: BookTheme[]
  topics: TopicKey[]
  why: string
  ages: [number, number]
  is_story_book: boolean
}

/** One entry of content/curated/book_rejected.json: kept so a re-run lookup doesn't ask again */
interface Rejected { olid: string; title: string; reason?: string }

interface Candidate { olid: string; pages?: number | null }
interface Seed { kind: 'author' | 'series' | 'title'; query: string }

/** One entry of content/curated/books.json (see content/curated/README.md) */
interface ShelfBook {
  id: string
  title: string
  authors: string[]
  year?: number
  olid: string
  isbn?: string
  cover_id?: number
  series?: string
  themes: BookTheme[]
  ages: [number, number]
  topics: TopicKey[]
  why: string
  family_note?: string
}

interface Draft extends Omit<ShelfBook, 'id'> {
  status: Status
  reason?: string
}

const STORAGE = 'nurture:book-review'
const THEME_KEYS = Object.keys(BOOK_THEMES) as BookTheme[]
// Picture books ~32 pages, Elephant & Piggie ~60, Paddington novels 124+
const PICTURE_BOOK_MAX_PAGES = 72

const unique = <T,>(xs: T[]) => [...new Set(xs)]

/** "Paddington at the Zoo (Paddington)" -> "paddington-at-the-zoo" */
function slug(title: string) {
  return title.toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[’']/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Ages come from page count, not the model: it put every book at 2-6 */
function agesFromPages(pages?: number | null): [number, number] | null {
  if (!pages) return null
  return pages <= PICTURE_BOOK_MAX_PAGES ? [2, 6] : [7, 10]
}

function freshDraft(c: Classified, pages: number | null | undefined, seriesSeeds: Set<string>): Draft {
  return {
    status: 'pending',
    title: c.title,
    authors: c.authors,
    year: c.year,
    olid: c.olid,
    isbn: c.isbn,
    cover_id: c.cover_id,
    series: seriesSeeds.has(c.seed) ? c.seed : undefined,
    themes: unique(c.themes),
    ages: agesFromPages(pages) ?? c.ages,
    topics: [], // the model's topics are only suggestions: see the review card
    why: c.why,
    family_note: undefined,
  }
}

function fromShelf(b: ShelfBook): Draft {
  return { ...b, status: 'approved' }
}

function loadSaved(): Record<string, Draft> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE) ?? '{}')
  } catch {
    return {}
  }
}

function flags(c: Classified, d: Draft, pages: number | null | undefined, duplicateTitle: boolean) {
  const out: string[] = []
  if (!c.is_story_book) out.push('Model says: not a story book')
  if (!d.cover_id) out.push('No cover')
  if (!c.description) out.push('No description: check the line is not invented')
  if (/[^\u0000-\u024F\u2018-\u201F\u2013\u2014\u2026]/.test(d.why)) out.push('Odd characters in the line')
  if (pages && pages > PICTURE_BOOK_MAX_PAGES) out.push(`${pages} pages: chapter book?`)
  if (duplicateTitle) out.push('Similar title to another book')
  return out
}

/** Build books.json from approved drafts, with stable unique ids */
function toShelf(drafts: Draft[], existing: ShelfBook[]): ShelfBook[] {
  const idByOlid = new Map(existing.map((b) => [b.olid, b.id]))
  const used = new Set<string>()
  return drafts.map((d) => {
    let id = idByOlid.get(d.olid) ?? slug(d.title)
    for (let n = 2; used.has(id); n++) id = `${slug(d.title)}-${n}`
    used.add(id)
    const { status: _status, reason: _reason, ...rest } = d
    const book: ShelfBook = { id, ...rest, why: d.why.trim() }
    if (!book.family_note?.trim()) delete book.family_note
    // Leave out empty fields (Open Library has no cover for some books) instead of writing null
    for (const key of Object.keys(book) as (keyof ShelfBook)[]) {
      if (book[key] === null || book[key] === undefined || book[key] === '') delete book[key]
    }
    return book
  })
}

/** What Save writes: the approved shelf and the rejected list */
function payload(drafts: Draft[], existing: ShelfBook[]) {
  return {
    books: toShelf(drafts.filter((d) => d.status === 'approved'), existing),
    rejected: drafts.filter((d) => d.status === 'rejected')
      .map((d): Rejected => (d.reason ? { olid: d.olid, title: d.title, reason: d.reason } : { olid: d.olid, title: d.title })),
  }
}

export function BookReview() {
  const [data, setData] = useState<{ classified: Classified[]; pages: Map<string, number | null | undefined>; seeds: Seed[]; books: ShelfBook[]; rejected: Rejected[] } | null>(null)
  const [error, setError] = useState('')
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [filter, setFilter] = useState<Status | 'all'>('pending')
  const [seed, setSeed] = useState('all')
  const [savedJson, setSavedJson] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/__review/books')
      .then((r) => r.json())
      .then((d: { classified: Classified[]; candidates: Candidate[]; seeds: Seed[]; books: ShelfBook[]; rejected: Rejected[] }) => {
        const pages = new Map(d.candidates.map((c) => [c.olid, c.pages]))
        const seriesSeeds = new Set(d.seeds.filter((s) => s.kind === 'series').map((s) => s.query))
        const saved = loadSaved()
        const shelf = new Map(d.books.map((b) => [b.olid, b]))
        const rejected = new Map(d.rejected.map((r) => [r.olid, r]))
        const next: Record<string, Draft> = {}
        for (const c of d.classified) {
          const onShelf = shelf.get(c.olid)
          const no = rejected.get(c.olid)
          // The committed files win over the browser: books.json, then book_rejected.json
          next[c.olid] = onShelf
            ? fromShelf(onShelf)
            : no
              ? { ...(saved[c.olid] ?? freshDraft(c, pages.get(c.olid), seriesSeeds)), status: 'rejected', reason: no.reason }
              : saved[c.olid]?.status === 'pending' ? saved[c.olid] : freshDraft(c, pages.get(c.olid), seriesSeeds)
          // Page counts can arrive after a draft was saved (lookup re-run): upgrade ages you haven't edited
          const fromPages = agesFromPages(pages.get(c.olid))
          if (!onShelf && fromPages && next[c.olid].ages.join() === c.ages.join()) {
            next[c.olid] = { ...next[c.olid], ages: fromPages }
          }
        }
        setDrafts(next)
        setData({ classified: d.classified, pages, seeds: d.seeds, books: d.books, rejected: d.rejected })
        setSavedJson(JSON.stringify(payload(d.classified.map((c) => next[c.olid]), d.books)))
      })
      .catch(() => setError('Could not load the drafts. Is the Vite dev server running, and has classify.py been run?'))
  }, [])

  useEffect(() => {
    if (data) localStorage.setItem(STORAGE, JSON.stringify(drafts))
  }, [drafts, data])

  const titleCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const c of data?.classified ?? []) counts.set(slug(c.title), (counts.get(slug(c.title)) ?? 0) + 1)
    return counts
  }, [data])

  if (error) return <main className="p-8 text-warn">{error}</main>
  if (!data) return <main className="p-8 text-muted">Loading drafts…</main>

  const ordered = data.classified.map((c) => drafts[c.olid])
  const approved = ordered.filter((d) => d.status === 'approved')
  const body = payload(ordered, data.books)
  const shelf = body.books
  const dirty = JSON.stringify(body) !== savedJson
  const counts = { pending: 0, approved: 0, rejected: 0 }
  for (const d of ordered) counts[d.status]++

  const visible = data.classified.filter((c) =>
    (filter === 'all' || drafts[c.olid].status === filter) && (seed === 'all' || c.seed === seed))

  const update = (olid: string, patch: Partial<Draft>) =>
    setDrafts((ds) => ({ ...ds, [olid]: { ...ds[olid], ...patch } }))

  async function save() {
    setSaving(true)
    try {
      const r = await fetch('/__review/books', { method: 'POST', body: JSON.stringify(body) })
      if (!r.ok) throw new Error(await r.text())
      setSavedJson(JSON.stringify(body))
    } catch (e) {
      alert(`Save failed: ${e}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <header className="sticky top-0 z-10 border-b border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-6 py-3">
          <h1 className="mr-2 text-xl font-black">Book review</h1>
          <nav className="flex gap-1 rounded-full bg-soft p-1 text-sm font-bold">
            {(['pending', 'approved', 'rejected', 'all'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1.5 ${filter === f ? 'bg-card shadow-card' : 'text-muted'}`}>
                {f === 'pending' ? 'To review' : f[0].toUpperCase() + f.slice(1)}
                {f !== 'all' && <span className="ml-1 text-muted">{counts[f]}</span>}
              </button>
            ))}
          </nav>
          <select value={seed} onChange={(e) => setSeed(e.target.value)}
            className="rounded-full border border-line bg-card px-3 py-1.5 text-sm font-bold">
            <option value="all">All seeds</option>
            {unique(data.classified.map((c) => c.seed)).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-sm text-muted">{dirty ? 'Unsaved changes' : `books.json: ${shelf.length} books`}</span>
            <button onClick={save} disabled={!dirty || saving}
              className="rounded-full bg-brand px-4 py-2 text-sm font-black text-white disabled:opacity-40">
              {saving ? 'Saving…' : `Save ${approved.length} books`}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-6">
        {visible.length === 0 && <p className="py-16 text-center text-muted">Nothing here.</p>}
        {visible.map((c) => (
          <ReviewCard key={c.olid} c={c} d={drafts[c.olid]} pages={data.pages.get(c.olid)}
            flags={flags(c, drafts[c.olid], data.pages.get(c.olid), (titleCounts.get(slug(c.title)) ?? 0) > 1)}
            onChange={(patch) => update(c.olid, patch)}
            onReset={() => update(c.olid, freshDraft(c, data.pages.get(c.olid), new Set(data.seeds.filter((s) => s.kind === 'series').map((s) => s.query))))} />
        ))}
      </main>
    </div>
  )
}

function Chip({ on, suggested, children, onClick }: { on: boolean; suggested?: boolean; children: string; onClick: () => void }) {
  const style = on
    ? 'border-brand bg-brand text-white'
    : suggested ? 'border-dashed border-brand text-accent' : 'border-line text-muted'
  return (
    <button type="button" onClick={onClick} className={`rounded-full border px-2.5 py-1 text-xs font-bold ${style}`}>
      {children}
    </button>
  )
}

function ReviewCard({ c, d, pages, flags, onChange, onReset }: {
  c: Classified
  d: Draft
  pages: number | null | undefined
  flags: string[]
  onChange: (patch: Partial<Draft>) => void
  onReset: () => void
}) {
  const [picking, setPicking] = useState(false)
  const [showDescription, setShowDescription] = useState(false)
  const suggested = unique(c.topics)
  const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])

  if (d.status === 'rejected') {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 opacity-60 shadow-card">
        <span className="flex-1 truncate text-sm font-bold line-through">{c.title}</span>
        <span className="text-xs text-muted">{d.reason ?? c.seed}</span>
        <button onClick={() => onChange({ status: 'pending', reason: undefined })} className="text-sm font-bold text-accent">Undo</button>
      </div>
    )
  }

  return (
    <article className={`grid grid-cols-[120px_1fr_1fr] gap-5 rounded-[20px] bg-card p-5 shadow-card ${d.status === 'approved' ? 'ring-2 ring-[#2A7D56]' : ''}`}>
      {/* Cover */}
      <div className="flex flex-col items-center gap-2">
        {d.cover_id
          ? <img src={`https://covers.openlibrary.org/b/id/${d.cover_id}-M.jpg`} alt="" className="h-40 w-full rounded object-contain" />
          : <div className="grid h-40 w-full place-items-center rounded bg-soft text-xs text-muted">No cover</div>}
        <button onClick={() => setPicking((p) => !p)} className="text-xs font-bold text-accent">
          {picking ? 'Close covers' : 'Change cover'}
        </button>
      </div>

      {/* Facts from Open Library: read-only */}
      <div className="flex flex-col gap-2 text-sm">
        <div>
          <a href={`https://openlibrary.org${c.olid}`} target="_blank" rel="noreferrer" className="text-lg font-black leading-tight hover:underline">
            {c.title}
          </a>
          <p className="text-muted">
            {c.authors.join(', ')}{c.year ? ` · ${c.year}` : ''}{pages ? ` · ${pages} pages` : ''}{c.editions ? ` · ${c.editions} editions` : ''}
          </p>
          <p className="text-xs text-muted">Seed: {c.seed}</p>
        </div>
        {flags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {flags.map((f) => <li key={f} className="rounded-full bg-warn-bg px-2 py-0.5 text-xs font-bold text-warn">{f}</li>)}
          </ul>
        )}
        {c.description
          ? (
            <div>
              <p className={`leading-relaxed text-muted2 ${showDescription ? '' : 'line-clamp-4'}`}>{c.description}</p>
              <button onClick={() => setShowDescription((s) => !s)} className="text-xs font-bold text-accent">
                {showDescription ? 'Less' : 'More'}
              </button>
            </div>
          )
          : <p className="italic text-muted">No description in Open Library.</p>}
        {c.subjects && c.subjects.length > 0 && (
          <p className="text-xs text-muted">Subjects: {c.subjects.slice(0, 10).join(' · ')}</p>
        )}
      </div>

      {/* The draft: editable */}
      <div className="flex flex-col gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-black uppercase tracking-wider text-muted">Why read it (model's draft)</span>
          <textarea value={d.why} onChange={(e) => onChange({ why: e.target.value })} rows={3}
            className="rounded-xl border border-line bg-soft px-3 py-2 leading-relaxed" />
          <span className={`self-end text-xs ${d.why.length > 200 ? 'text-warn' : 'text-muted'}`}>{d.why.length}/200</span>
        </label>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-black uppercase tracking-wider text-muted">Themes (first is main)</span>
          <div className="flex flex-wrap gap-1.5">
            {THEME_KEYS.map((t) => (
              <Chip key={t} on={d.themes.includes(t)} onClick={() => onChange({ themes: toggle(d.themes, t) })}>
                {BOOK_THEMES[t]}
              </Chip>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-black uppercase tracking-wider text-muted">
            Topics <span className="font-bold normal-case tracking-normal">(dashed = model's guess, tap to accept; usually none)</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {TOPICS.map((t) => (
              <Chip key={t.key} on={d.topics.includes(t.key)} suggested={suggested.includes(t.key)}
                onClick={() => onChange({ topics: toggle(d.topics, t.key) })}>
                {t.title}
              </Chip>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-black uppercase tracking-wider text-muted">Ages</span>
          {[0, 1].map((i) => (
            <input key={i} type="number" min={1} max={12} value={d.ages[i]}
              onChange={(e) => {
                const ages = [...d.ages] as [number, number]
                ages[i] = Number(e.target.value)
                onChange({ ages })
              }}
              className="w-14 rounded-lg border border-line bg-soft px-2 py-1" />
          ))}
          <span className="text-xs text-muted">{pages ? `from ${pages} pages` : 'no page count'}</span>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-black uppercase tracking-wider text-muted">Loved at home (optional, your words)</span>
          <input value={d.family_note ?? ''} onChange={(e) => onChange({ family_note: e.target.value })}
            placeholder="What your child loves about it"
            className="rounded-xl border border-line bg-soft px-3 py-2" />
        </label>

        <div className="mt-1 flex items-center gap-2">
          {d.status === 'approved'
            ? <button onClick={() => onChange({ status: 'pending' })} className="rounded-full border border-line px-4 py-2 font-black">Unapprove</button>
            : <button onClick={() => onChange({ status: 'approved' })} disabled={!d.why.trim() || d.themes.length === 0}
                className="rounded-full bg-[#2A7D56] px-4 py-2 font-black text-white disabled:opacity-40">Approve</button>}
          <button onClick={() => onChange({ status: 'rejected' })} className="rounded-full border border-line px-4 py-2 font-black text-warn">Reject</button>
          <button onClick={onReset} className="ml-auto text-xs font-bold text-muted">Reset draft</button>
        </div>
      </div>

      {picking && (
        <CoverPicker olid={c.olid} current={d.cover_id}
          onPick={(cover_id) => { onChange({ cover_id }); setPicking(false) }} />
      )}
    </article>
  )
}

/** Other edition covers for the same work, straight from Open Library */
function CoverPicker({ olid, current, onPick }: { olid: string; current?: number; onPick: (id: number | undefined) => void }) {
  const [covers, setCovers] = useState<number[] | null>(null)

  useEffect(() => {
    fetch(`https://openlibrary.org${olid}.json`)
      .then((r) => r.json())
      .then((w: { covers?: number[] }) => setCovers((w.covers ?? []).filter((id) => id > 0).slice(0, 30)))
      .catch(() => setCovers([]))
  }, [olid])

  return (
    <div className="col-span-3 rounded-2xl bg-soft p-3">
      {covers === null && <p className="text-sm text-muted">Loading covers…</p>}
      {covers?.length === 0 && <p className="text-sm text-muted">No other covers for this book.</p>}
      <div className="flex flex-wrap gap-2">
        {covers?.map((id) => (
          <button key={id} onClick={() => onPick(id)}
            className={`overflow-hidden rounded border-2 ${id === current ? 'border-brand' : 'border-transparent'}`}>
            <img src={`https://covers.openlibrary.org/b/id/${id}-S.jpg`} alt="" loading="lazy" className="h-20 w-14 object-cover" />
          </button>
        ))}
        <button onClick={() => onPick(undefined)} className="h-20 w-14 rounded border border-dashed border-line text-[10px] text-muted">
          No cover
        </button>
      </div>
    </div>
  )
}
