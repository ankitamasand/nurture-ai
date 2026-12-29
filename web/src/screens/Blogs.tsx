import { useState } from 'react'
import { Link } from 'react-router'
import { Illustration } from '../components/Illustration'
import { ARTICLES } from '../lib/articles'
import { capitalise, displayName } from '../lib/format'
import { useStore } from '../lib/useStore'

const fitsAge = (ages: string, age: number) => {
  const [lo, hi] = ages.split('-').map(Number)
  return age >= lo && age <= (hi || lo)
}

export function Blogs() {
  const { child } = useStore()
  const age = child?.age ?? 3
  const [mine, setMine] = useState(true)
  const list = ARTICLES.filter((a) => !mine || fitsAge(a.ages, age))

  return (
    <main className="flex flex-col px-5 pb-6 pt-5">
      <h1 className="text-[28px] font-black">Blogs</h1>
      <p className="mt-1 text-sm text-muted">Short reads on everyday moments, with real examples and words to try.</p>

      <div className="mt-4 flex gap-2">
        {([[true, `For ${capitalise(displayName(child))}, age ${age}`], [false, 'All']] as const).map(([value, label]) => (
          <button key={label} onClick={() => setMine(value)} aria-pressed={mine === value}
            className={`h-9 rounded-full px-4 text-[13px] ${mine === value ? 'bg-brand font-black text-white' : 'border-[1.5px] border-line font-bold'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {list.map((a) => (
          <Link key={a.slug} to={`/blogs/${a.slug}`} className="flex flex-col overflow-hidden rounded-[22px] bg-card shadow-card">
            <span className="flex h-[150px] items-center justify-center overflow-hidden bg-t4">
              <Illustration name={a.illustration} className="h-[150px] w-auto" />
            </span>
            <span className="flex flex-col gap-1.5 px-4 pb-4 pt-3.5">
              <span className="text-[17px] font-black leading-snug">{a.title}</span>
              <span className="text-[14px] leading-snug text-muted">{a.summary}</span>
              <span className="text-[12px] font-extrabold text-muted">
                {a.readMinutes} min read · Ages {a.ages.replace('-', '–')}{a.status === 'draft' ? ' · Draft' : ''}
              </span>
            </span>
          </Link>
        ))}
        {list.length === 0 && <p className="mt-6 text-center text-sm text-muted">No posts for this age yet. Try All.</p>}
      </div>
    </main>
  )
}
