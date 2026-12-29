import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AskBox } from '../components/AskBox'
import { Avatar } from '../components/Avatar'
import { ChildSwitcher } from '../components/ChildSwitcher'
import { Icon } from '../components/Icon'
import { Illustration } from '../components/Illustration'
import { VoiceSheet } from '../components/VoiceSheet'
import { ACTIVITIES, GUIDES, TOPICS, fillName } from '../lib/content'
import { capitalise, displayName, greeting, relativeTime } from '../lib/format'
import { useStore } from '../lib/useStore'

export function Home() {
  const { state, dispatch, child, ask } = useStore()
  const navigate = useNavigate()
  const [sheet, setSheet] = useState<'switcher' | 'voice' | null>(null)
  const name = displayName(child)

  const go = (question: string) => navigate(`/ask/${ask(question)}`)

  const guide = GUIDES[0]
  const done = Math.min(state.guideProgress[guide.id] ?? 0, guide.days.length)
  const guideFinished = done >= guide.days.length
  const [featured] = useState(() => ACTIVITIES[Math.floor(Date.now() / 86_400_000) % ACTIVITIES.length])
  const recent = state.threads.filter((t) => t.childId === child?.id).sort((a, b) => b.updatedAt - a.updatedAt)[0]

  return (
    <main className="flex flex-col px-5 pb-6 pt-4">
      <div className="flex items-center gap-2">
        <button onClick={() => setSheet('switcher')} aria-label="Switch child"
          className="flex min-h-[52px] min-w-0 flex-1 items-center gap-3 text-left">
          <Avatar gender={child?.gender ?? 'none'} size={48} />
          <span className="flex min-w-0 flex-col">
            <span className="text-sm font-bold text-muted">{greeting()}</span>
            <span className="flex items-center gap-1 text-[17px] font-black">
              <span className="truncate">{capitalise(name)}, {child?.age}</span>
              <Icon name="chevronDown" size={16} strokeWidth={2.6} />
            </span>
          </span>
        </button>
        <button onClick={() => dispatch({ type: 'toggleNight' })} aria-label={state.night ? 'Switch to day mode' : 'Switch to night mode'}
          className="grid size-11 place-items-center rounded-full border-[1.5px] border-line bg-card">
          <Icon name={state.night ? 'sun' : 'moon'} />
        </button>
      </div>

      <h1 className="mt-6 text-[32px] font-black leading-[1.1] tracking-tight">What's on your mind today?</h1>
      <div className="mt-4">
        <AskBox id="home-ask" placeholder={`Tell me what's going on with ${name}…`} onAsk={go} onVoice={() => setSheet('voice')} />
      </div>

      <Link to={`/guide/${guide.id}`} className="mt-4 flex min-h-[84px] items-center gap-3.5 rounded-[22px] bg-brand px-4 py-3.5 text-white">
        <Illustration name="confidence" className="h-14 w-[74px] shrink-0 rounded-xl bg-[#6E5FD8]" />
        <span className="flex flex-1 flex-col gap-1.5">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#E4DFFC]">
            Your guide · {guideFinished ? 'Complete' : `Day ${done + 1} of ${guide.days.length}`}
          </span>
          <span className="font-black">{guideFinished ? `${guide.title}: done!` : `Today: ${fillName(guide.days[done].title, name).toLowerCase()}`}</span>
          <span className="block h-1.5 overflow-hidden rounded-full bg-[#7D6FE0]">
            <span className="block h-full rounded-full bg-[#FFD36E]" style={{ width: `${(done / guide.days.length) * 100}%` }} />
          </span>
        </span>
      </Link>

      <h2 className="mb-2.5 mt-6 text-[13px] font-black uppercase tracking-wider text-muted">Ask about</h2>
      <div className="grid grid-cols-2 gap-3">
        {TOPICS.map((t) => (
          <button key={t.key} onClick={() => go(t.starter(name))}
            className={`flex min-h-[140px] flex-col gap-1.5 rounded-[22px] p-3.5 text-left ${t.tint}`}>
            <Illustration name={`t_${t.key}`} className="size-[54px]" />
            <span className="text-[17px] font-black">{t.title}</span>
            <span className="text-[13px] leading-snug text-muted2">{t.sub}</span>
          </button>
        ))}
      </div>

      <h2 className="mb-2.5 mt-6 text-[13px] font-black uppercase tracking-wider text-muted">Activity of the day</h2>
      <Link to={`/activity/${featured.id}`} className="flex flex-col overflow-hidden rounded-[22px] bg-card shadow-card">
        <span className="flex h-[124px] items-center justify-center bg-t2">
          <Illustration name={featured.id} className="h-[124px] w-[200px]" />
        </span>
        <span className="flex flex-col gap-1 px-4 py-3.5">
          <span className="text-[17px] font-black">{featured.title}</span>
          <span className="text-[13px] text-muted">{featured.mins} min · {featured.place} · Picked for {name}</span>
        </span>
      </Link>

      {recent && (
        <>
          <h2 className="mb-2.5 mt-6 text-[13px] font-black uppercase tracking-wider text-muted">Pick up where you left off</h2>
          <Link to={`/ask/${recent.id}`} className="flex min-h-[72px] items-center gap-3 rounded-[20px] bg-card px-3.5 py-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-soft">
              <Illustration name={`t_${recent.topic ?? 'other'}`} className="size-10" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate font-extrabold">{recent.title}</span>
              <span className="text-[13px] text-muted">{relativeTime(recent.updatedAt)}</span>
            </span>
            <Icon name="chevronRight" size={18} />
          </Link>
        </>
      )}

      {sheet === 'switcher' && <ChildSwitcher onClose={() => setSheet(null)} />}
      {sheet === 'voice' && <VoiceSheet onClose={() => setSheet(null)} onAsk={(q) => { setSheet(null); go(q) }} />}
    </main>
  )
}
