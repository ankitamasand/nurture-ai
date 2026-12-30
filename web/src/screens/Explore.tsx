import { useState } from 'react'
import { Link, NavLink, useNavigate, useParams } from 'react-router'
import { BookSheet } from '../components/BookSheet'
import { BookCover } from '../components/BookCover'
import { Illustration } from '../components/Illustration'
import { ACTIVITIES, ACTIVITY_CATEGORIES, BOOK_THEMES, BOOKS, GUIDES, MILESTONES, type Book, type BookTheme } from '../lib/content'
import { capitalise, displayName } from '../lib/format'
import { PLAY_THEMES, PRETEND_GAMES, PRETEND_INTRO, type PlayTheme } from '../lib/pretend'
import { useStore } from '../lib/useStore'

const TABS = [
  ['activities', 'Activities'],
  ['pretend', 'Pretend'],
  ['guides', 'Guides'],
  ['books', 'Books'],
  ['milestones', 'Milestones'],
] as const

type Tab = (typeof TABS)[number][0]

function Chips<T extends string>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {options.map(([key, label]) => (
        <button key={key} onClick={() => onChange(key)} aria-pressed={value === key}
          className={`h-[38px] rounded-full px-3.5 text-[13px] ${value === key ? 'border-[1.5px] border-brand bg-t3 font-black text-accent' : 'border-[1.5px] border-line bg-card font-bold'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}

function Activities() {
  const { state } = useStore()
  const [filter, setFilter] = useState<'all' | 'quick' | 'indoor' | 'outdoor'>('all')
  const shown = ACTIVITIES.filter((a) =>
    filter === 'all' ? true : filter === 'quick' ? a.mins <= 5 : filter === 'indoor' ? a.place !== 'Outdoor' : a.place !== 'Indoor')
  return (
    <>
      <Chips options={[['all', 'All'], ['quick', '5 min'], ['indoor', 'Indoor'], ['outdoor', 'Outdoor']]} value={filter} onChange={setFilter} />
      <div className="mt-3.5 grid grid-cols-2 gap-3">
        {shown.map((a) => (
          <Link key={a.id} to={`/activity/${a.id}`} className="flex flex-col overflow-hidden rounded-[20px] bg-card shadow-card">
            <span className={`relative flex h-[110px] items-center justify-center ${ACTIVITY_CATEGORIES[a.cat].tint}`}>
              <Illustration name={a.id} className="h-[110px] w-40" />
              {state.doneActivities.includes(a.id) && (
                <span className="absolute right-2 top-2 rounded-full bg-[#2E8A5F] px-2.5 py-1 text-[11px] font-black text-white">Done</span>
              )}
            </span>
            <span className="flex flex-col gap-0.5 px-3 pb-3 pt-2.5">
              <span className="text-[15px] font-black leading-tight">{a.title}</span>
              <span className="text-xs leading-snug text-muted">{a.mins} min · {a.place} · {ACTIVITY_CATEGORIES[a.cat].label}</span>
            </span>
          </Link>
        ))}
      </div>
    </>
  )
}

function Pretend() {
  const { state } = useStore()
  return (
    <div className="mt-4 flex flex-col gap-5">
      <div className="rounded-[22px] bg-hero p-4">
        <p className="text-[17px] font-black">{PRETEND_INTRO.title}</p>
        <p className="mt-1.5 text-[14px] leading-relaxed text-muted2">{PRETEND_INTRO.text}</p>
      </div>
      {(Object.keys(PLAY_THEMES) as PlayTheme[]).map((theme) => (
        <section key={theme}>
          <h2 className="text-[17px] font-black">{PLAY_THEMES[theme].label}</h2>
          <p className="text-[13px] text-muted">{PLAY_THEMES[theme].sub}</p>
          <div className="mt-2.5 grid grid-cols-2 gap-3">
            {PRETEND_GAMES.filter((g) => g.theme === theme).map((g) => (
              <Link key={g.id} to={`/play/${g.id}`} className="flex flex-col overflow-hidden rounded-[20px] bg-card shadow-card">
                <span className={`relative flex h-[110px] items-center justify-center ${PLAY_THEMES[theme].tint}`}>
                  <Illustration name={g.id} className="h-[110px] w-40" />
                  {state.doneActivities.includes(g.id) && (
                    <span className="absolute right-2 top-2 rounded-full bg-[#2E8A5F] px-2.5 py-1 text-[11px] font-black text-white">Done</span>
                  )}
                </span>
                <span className="flex flex-col gap-0.5 px-3 pb-3 pt-2.5">
                  <span className="text-[15px] font-black leading-tight">{g.title}</span>
                  <span className="text-xs leading-snug text-muted">{g.mins} min · Ages {g.ages}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function Guides() {
  const { state } = useStore()
  return (
    <div className="mt-4 flex flex-col gap-3">
      {GUIDES.map((g) => {
        const done = Math.min(state.guideProgress[g.id] ?? 0, g.days.length)
        const status = done === 0 ? 'Not started' : done >= g.days.length ? 'Complete' : `Day ${done + 1} of ${g.days.length}`
        return (
          <Link key={g.id} to={`/guide/${g.id}`} className="flex flex-col overflow-hidden rounded-[22px] bg-card shadow-card">
            <span className={`flex h-[130px] items-center justify-center ${g.tint}`}>
              <Illustration name={g.id} className="h-[130px] w-[190px]" />
            </span>
            <span className="flex flex-col gap-1.5 px-4 pb-4 pt-3.5">
              <span className="text-[17px] font-black">{g.title}</span>
              <span className="text-[13px] text-muted">{g.days.length} days · {status}</span>
              <span className="block h-1.5 overflow-hidden rounded-full bg-soft">
                <span className="block h-full rounded-full bg-brand" style={{ width: `${(done / g.days.length) * 100}%` }} />
              </span>
            </span>
          </Link>
        )
      })}
    </div>
  )
}

function Books() {
  const { child } = useStore()
  const [theme, setTheme] = useState<'all' | BookTheme>('all')
  const [open, setOpen] = useState<Book | null>(null)
  const age = child?.age ?? 3
  const shown = BOOKS.filter((b) => theme === 'all' || b.theme === theme)
  // Only themes the shelf actually has, so no chip leads to an empty list
  const themes = (Object.keys(BOOK_THEMES) as BookTheme[]).filter((t) => BOOKS.some((b) => b.theme === t))
  return (
    <>
      <Chips options={[['all', 'All'], ...themes.map((t) => [t, BOOK_THEMES[t]] as [BookTheme, string])]} value={theme} onChange={setTheme} />
      <div className="mt-3.5 grid grid-cols-2 gap-3.5">
        {shown.map((b) => (
          <button key={b.id} onClick={() => setOpen(b)} className="flex flex-col gap-2 text-left">
            <span className="flex h-[190px] flex-col justify-between rounded-[6px_16px_16px_6px] py-2.5 pl-4 pr-2.5 shadow-[inset_6px_0_0_rgba(0,0,0,0.12),0_6px_14px_var(--shadow)]"
              style={{ background: b.cover }}>
              <BookCover book={b} className="h-[120px] w-[116px] self-center rounded-[3px]" />
              <span className="text-[15px] font-black leading-tight text-white">{b.title}</span>
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-[13px] font-extrabold">{b.author}</span>
              <span className="text-xs text-muted">
                Ages {b.ages[0]}–{b.ages[1]} · {BOOK_THEMES[b.theme]}
                {age < b.ages[0] ? ' · a little old yet' : age > b.ages[1] ? ' · a bit young' : ''}
              </span>
            </span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted">Every book on this shelf is picked by people, never generated by AI.</p>
      {open && <BookSheet book={open} onClose={() => setOpen(null)} />}
    </>
  )
}

function Milestones() {
  const { state, dispatch, child, ask } = useStore()
  const navigate = useNavigate()
  if (!child) return null
  const answers = state.milestones[child.id] ?? {}
  const all = MILESTONES.flatMap((g) => g.items)
  const yes = all.filter(([id]) => answers[id] === 'yes').length
  const notYet = all.filter(([id]) => answers[id] === 'notyet')
  const name = displayName(child)
  const set = (id: string, value: 'yes' | 'notyet') =>
    dispatch({ type: 'setMilestone', childId: child.id, id, value: answers[id] === value ? null : value })

  function prepare() {
    const detail = notYet.length === 1 ? notYet[0][1].toLowerCase() : 'a few things on the CDC milestone checklist'
    navigate(`/ask/${ask(`${capitalise(name)} is ${child!.age} and isn't yet doing this: ${detail}. Should I talk to a doctor?`)}`)
  }

  return (
    <>
      <div className="mt-4 flex items-center gap-3.5 rounded-[22px] bg-card p-4">
        <svg width="60" height="60" viewBox="0 0 60 60" aria-hidden="true" className="shrink-0">
          <circle cx="30" cy="30" r="25" fill="none" stroke="#DCD6FA" strokeWidth="8" />
          <circle cx="30" cy="30" r="25" fill="none" stroke="#5847C7" strokeWidth="8" strokeLinecap="round"
            strokeDasharray={`${(yes / all.length) * 157} 158`} transform="rotate(-90 30 30)" />
        </svg>
        <span className="flex flex-1 flex-col gap-1">
          <span className="font-black">By 3 years</span>
          <span className="text-[13px] leading-snug text-muted">{yes} of {all.length} checked so far. Tick them off as you notice them.</span>
        </span>
        <Illustration name="milestones" className="h-[60px] w-20 shrink-0" />
      </div>
      <p className="mx-0.5 mt-2.5 text-xs leading-relaxed text-muted">
        From the CDC's “Learn the Signs. Act Early.” checklist for age 3{child.age !== 3 ? ` (shown for ${name}, age ${child.age}; more ages coming)` : ''}. It isn't a test: every child grows at their own pace.
      </p>

      {notYet.length > 0 && (
        <div className="mt-3.5 flex flex-col gap-2 rounded-[20px] bg-warn-bg p-4">
          <span className="font-black text-warn">Worth mentioning to {name}'s doctor</span>
          <span className="text-sm leading-relaxed">
            {notYet.length === 1 ? `Not yet: “${notYet[0][1]}”.` : `${notYet.length} skills aren't there yet.`} That's often fine, and a doctor can tell you for sure.
          </span>
          <button onClick={prepare} className="min-h-11 self-start rounded-[14px] bg-[#C2522B] px-4 text-sm font-extrabold text-white">Help me prepare</button>
        </div>
      )}

      {MILESTONES.map((group) => (
        <section key={group.label}>
          <h3 className="mb-2 mt-5 text-[13px] font-black uppercase tracking-wider text-muted">{group.label}</h3>
          <div className="overflow-hidden rounded-[20px] bg-card">
            {group.items.map(([id, text]) => (
              <div key={id} className="flex flex-col gap-2 border-b border-line px-3.5 py-3 last:border-b-0">
                <span className="text-[15px] font-bold leading-snug">{text}</span>
                <div className="flex gap-2">
                  <button onClick={() => set(id, 'yes')} aria-pressed={answers[id] === 'yes'}
                    className={`h-9 rounded-full px-3.5 text-[13px] ${answers[id] === 'yes' ? 'border-[1.5px] border-[#2E8A5F] bg-t4 font-black' : 'border-[1.5px] border-line font-bold'}`}>Yes</button>
                  <button onClick={() => set(id, 'notyet')} aria-pressed={answers[id] === 'notyet'}
                    className={`h-9 rounded-full px-3.5 text-[13px] ${answers[id] === 'notyet' ? 'border-[1.5px] border-[#C2522B] bg-t5 font-black' : 'border-[1.5px] border-line font-bold'}`}>Not yet</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  )
}

export function Explore() {
  const { tab = 'activities' } = useParams()
  const { child } = useStore()
  const current = (TABS.some(([k]) => k === tab) ? tab : 'activities') as Tab

  return (
    <main className="flex flex-col px-5 pb-6 pt-5">
      <h1 className="text-[28px] font-black">Explore</h1>
      <p className="mt-1 text-sm text-muted">Picked for {capitalise(displayName(child))}, age {child?.age}</p>
      <div className="mt-3.5 h-[120px] shrink-0 overflow-hidden rounded-[22px] bg-t4">
        <Illustration name="explore" className="h-[120px] w-full" />
      </div>
      <nav aria-label="Explore sections" className="mt-4 grid grid-cols-5 gap-1 rounded-[18px] bg-card p-1">
        {TABS.map(([key, label]) => (
          <NavLink key={key} to={`/explore/${key}`} replace
            className={() => `grid h-10 place-items-center rounded-[14px] text-[12.5px] ${current === key ? 'bg-brand font-black text-white' : 'font-extrabold text-muted'}`}
            aria-current={current === key ? 'page' : undefined}>
            {label}
          </NavLink>
        ))}
      </nav>
      {current === 'activities' && <Activities />}
      {current === 'pretend' && <Pretend />}
      {current === 'guides' && <Guides />}
      {current === 'books' && <Books />}
      {current === 'milestones' && <Milestones />}
    </main>
  )
}
