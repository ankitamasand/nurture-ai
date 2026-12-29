import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { BackButton } from '../components/BackButton'
import { Illustration } from '../components/Illustration'
import { SourceChip } from '../components/SourceChip'
import { SourceSheet } from '../components/SourceSheet'
import { ACTIVITIES, ACTIVITY_CATEGORIES, SOURCES, fillName, type CuratedSource } from '../lib/content'
import { displayName } from '../lib/format'
import { useStore } from '../lib/useStore'

export function ActivityDetail() {
  const { id } = useParams()
  const { state, dispatch, child } = useStore()
  const [showSource, setShowSource] = useState(false)
  const activity = ACTIVITIES.find((a) => a.id === id)
  if (!activity) return <Navigate to="/explore" replace />

  const cat = ACTIVITY_CATEGORIES[activity.cat]
  const src: CuratedSource = SOURCES[activity.src]
  const saved = state.savedActivities.includes(activity.id)
  const done = state.doneActivities.includes(activity.id)
  const name = displayName(child)

  return (
    <main className="flex min-h-dvh flex-col">
      <div className={`relative flex h-[220px] shrink-0 items-center justify-center ${cat.tint}`}>
        <BackButton fallback="/explore" className="absolute left-3 top-3 !rounded-full bg-white text-[#2A2547]" />
        <Illustration name={activity.id} className="h-[210px] w-[290px]" />
      </div>
      <div className="flex flex-col gap-3.5 p-5">
        <h1 className="text-[26px] font-black leading-tight">{activity.title}</h1>
        <div className="flex flex-wrap gap-2">
          {[`${activity.mins} min`, activity.place, cat.label, 'Ages 2–6'].map((p) => (
            <span key={p} className="rounded-full bg-card px-3 py-1.5 text-[13px] font-extrabold">{p}</span>
          ))}
        </div>
        <div className="rounded-[18px] bg-card px-4 py-3.5">
          <p className="text-xs font-black uppercase tracking-wider text-muted">You'll need</p>
          <p className="mt-1.5 text-[15px] leading-relaxed">{activity.need}</p>
        </div>
        <h2 className="mt-1 text-xs font-black uppercase tracking-wider text-muted">How to play</h2>
        <ol className="flex flex-col gap-3">
          {activity.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-sm font-black text-white">{i + 1}</span>
              <p className="mt-0.5 text-[15px] leading-relaxed">{fillName(step, name)}</p>
            </li>
          ))}
        </ol>
        <figure className="flex flex-col gap-1 rounded-[18px] border-l-4 border-brand bg-card px-4 py-3">
          <figcaption className="text-[11px] font-black uppercase tracking-wider text-accent">Try saying</figcaption>
          <blockquote className="text-[15px] font-bold leading-snug">“{fillName(activity.say, name)}”</blockquote>
        </figure>
        <div className="grid grid-cols-2 gap-2.5">
          {([['Younger', activity.younger], ['Older', activity.older]] as const).map(([label, text]) => (
            <div key={label} className="rounded-[18px] bg-card px-3.5 py-3">
              <p className="text-xs font-black uppercase tracking-wider text-muted">{label}</p>
              <p className="mt-1 text-[14px] leading-snug">{fillName(text, name)}</p>
            </div>
          ))}
        </div>
        <div className="rounded-[18px] bg-card px-4 py-3">
          <p className="text-xs font-black uppercase tracking-wider text-muted">If it’s not working</p>
          <p className="mt-1 text-[15px] leading-relaxed">{fillName(activity.stuck, name)}</p>
        </div>
        <div className="flex flex-col gap-1.5 rounded-[18px] bg-t3 px-4 py-3.5">
          <p className="text-xs font-black uppercase tracking-wider text-accent">Why it helps</p>
          <p className="text-[15px] leading-relaxed">
            {activity.why}
            <SourceChip label={src.pub} ariaLabel={`Source: ${src.title}, ${src.publisher}`} onClick={() => setShowSource(true)} />
          </p>
        </div>
        <div className="mt-1 flex gap-2.5">
          <button onClick={() => dispatch({ type: 'toggleList', list: 'savedActivities', id: activity.id })} aria-pressed={saved}
            className={`h-[52px] flex-1 rounded-2xl font-extrabold ${saved ? 'border-2 border-brand bg-t3 text-accent' : 'border-[1.5px] border-line bg-card'}`}>
            {saved ? 'Saved' : 'Save'}
          </button>
          {done ? (
            <span className="grid h-[52px] flex-[2] place-items-center rounded-2xl bg-t4 font-black">You did it together!</span>
          ) : (
            <button onClick={() => dispatch({ type: 'toggleList', list: 'doneActivities', id: activity.id })}
              className="h-[52px] flex-[2] rounded-2xl bg-brand font-black text-white">We did it</button>
          )}
        </div>
      </div>
      {showSource && (
        <SourceSheet onClose={() => setShowSource(false)}
          source={{ pub: src.pub, publisher: src.publisher, title: src.title, section: activity.section, excerpt: activity.excerpt, url: src.url, attribution: src.attribution }} />
      )}
    </main>
  )
}
