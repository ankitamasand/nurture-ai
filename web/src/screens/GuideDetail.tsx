import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { BackButton } from '../components/BackButton'
import { Icon } from '../components/Icon'
import { Illustration } from '../components/Illustration'
import { SourceChip } from '../components/SourceChip'
import { SourceSheet } from '../components/SourceSheet'
import { GUIDES, SOURCES, fillName, type CuratedSource, type GuideDay } from '../lib/content'
import { displayName } from '../lib/format'
import { useStore } from '../lib/useStore'

export function GuideDetail() {
  const { id } = useParams()
  const { state, dispatch, child } = useStore()
  const [open, setOpen] = useState<GuideDay | null>(null)
  const guide = GUIDES.find((g) => g.id === id)
  if (!guide) return <Navigate to="/explore/guides" replace />

  const name = displayName(child)
  const done = Math.min(state.guideProgress[guide.id] ?? 0, guide.days.length)
  const complete = done >= guide.days.length

  return (
    <main className="flex min-h-dvh flex-col">
      <div className={`relative flex h-[200px] shrink-0 items-center justify-center ${guide.tint}`}>
        <BackButton fallback="/explore/guides" className="absolute left-3 top-3 !rounded-full bg-white text-[#2A2547]" />
        <Illustration name={guide.id} className="h-[180px] w-[260px]" />
      </div>
      <div className="flex flex-col gap-3 p-5">
        <h1 className="text-[26px] font-black leading-tight">{guide.title}</h1>
        <p className="text-[15px] leading-relaxed text-muted2">{guide.intro}</p>
        <div className="flex items-center gap-2.5">
          <span className="block h-2 flex-1 overflow-hidden rounded-full bg-card">
            <span className="block h-full rounded-full bg-brand" style={{ width: `${(done / guide.days.length) * 100}%` }} />
          </span>
          <span className="text-[13px] font-black">{complete ? 'Complete' : `Day ${done + 1} of ${guide.days.length}`}</span>
        </div>

        {guide.days.map((day, i) => {
          const src = SOURCES[day.src]
          if (i === done) {
            return (
              <div key={i} className="flex flex-col gap-2.5 rounded-[20px] border-2 border-brand bg-card p-4">
                <span className="text-xs font-black uppercase tracking-wider text-accent">Today · Day {i + 1}</span>
                <span className="text-lg font-black">{fillName(day.title, name)}</span>
                <p className="text-[15px] leading-relaxed">
                  {fillName(day.text, name)}
                  <SourceChip label={src.pub} ariaLabel={`Source: ${src.title}, ${src.publisher}`} onClick={() => setOpen(day)} />
                </p>
                <button onClick={() => dispatch({ type: 'advanceGuide', id: guide.id })}
                  className="min-h-12 rounded-[14px] bg-brand font-black text-white">I tried it today</button>
              </div>
            )
          }
          return (
            <div key={i} className={`flex min-h-14 items-center gap-3 rounded-[18px] px-4 ${i < done ? 'bg-card' : 'border-[1.5px] border-dashed border-line'}`}>
              {i < done ? (
                <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-[#2E8A5F] text-white"><Icon name="check" size={14} strokeWidth={3.5} /></span>
              ) : (
                <span className="size-[26px] shrink-0 rounded-full border-2 border-line" />
              )}
              <span className={`flex-1 text-[15px] ${i < done ? 'font-extrabold' : 'font-bold text-muted'}`}>Day {i + 1} · {fillName(day.title, name)}</span>
            </div>
          )
        })}

        {complete && (
          <div className="flex flex-col items-center gap-2 rounded-[20px] bg-t4 p-4 text-center">
            <span className="font-black">Guide complete. Lovely work, both of you.</span>
            <button onClick={() => dispatch({ type: 'resetGuide', id: guide.id })} className="min-h-11 text-sm font-extrabold text-accent underline">Start again</button>
          </div>
        )}
      </div>
      {open && (
        <SourceSheet onClose={() => setOpen(null)}
          source={{ pub: SOURCES[open.src].pub, publisher: SOURCES[open.src].publisher, title: SOURCES[open.src].title, section: open.section, excerpt: open.excerpt, url: SOURCES[open.src].url, attribution: (SOURCES[open.src] as CuratedSource).attribution }} />
      )}
    </main>
  )
}
