import { Navigate, useParams } from 'react-router'
import { BackButton } from '../components/BackButton'
import { Illustration } from '../components/Illustration'
import { fillName } from '../lib/content'
import { capitalise, displayName } from '../lib/format'
import { PLAY_THEMES, PRETEND_GAMES } from '../lib/pretend'
import { useStore } from '../lib/useStore'

const Label = ({ children }: { children: string }) => <p className="text-xs font-black uppercase tracking-wider text-muted">{children}</p>

// A big pretend-play game: roles, props, the story scene by scene, and lines to say in character
export function PlayDetail() {
  const { id } = useParams()
  const { state, dispatch, child } = useStore()
  const game = PRETEND_GAMES.find((g) => g.id === id)
  if (!game) return <Navigate to="/explore/pretend" replace />

  const theme = PLAY_THEMES[game.theme]
  const name = displayName(child)
  const fill = (text: string) => fillName(text, name)
  const saved = state.savedActivities.includes(game.id)
  const done = state.doneActivities.includes(game.id)

  return (
    <main className="flex min-h-dvh flex-col">
      <div className={`relative flex h-[220px] shrink-0 items-center justify-center ${theme.tint}`}>
        <BackButton fallback="/explore/pretend" className="absolute left-3 top-3 !rounded-full bg-white text-[#2A2547]" />
        <Illustration name={game.id} className="h-[210px] w-[290px]" />
      </div>
      <div className="flex flex-col gap-3.5 p-5">
        <h1 className="text-[26px] font-black leading-tight">{game.title}</h1>
        <div className="flex flex-wrap gap-2">
          {[`${game.mins} min`, `Ages ${game.ages}`, theme.label].map((p) => (
            <span key={p} className="rounded-full bg-card px-3 py-1.5 text-[13px] font-extrabold">{p}</span>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {([[capitalise(name), game.childRole], ['You', game.yourRole]] as const).map(([who, role]) => (
            <div key={who} className="rounded-[18px] bg-card px-3.5 py-3">
              <Label>{who}</Label>
              <p className="mt-1 text-[14px] font-bold leading-snug">{role}</p>
            </div>
          ))}
        </div>

        <div className="rounded-[18px] bg-card px-4 py-3.5">
          <Label>You'll need</Label>
          <p className="mt-1.5 text-[15px] leading-relaxed">{game.need}</p>
        </div>

        <h2 className="mt-1 text-xs font-black uppercase tracking-wider text-muted">How the story goes</h2>
        <ol className="flex flex-col gap-3">
          {game.scenes.map((scene, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-sm font-black text-white">{i + 1}</span>
              <p className="mt-0.5 text-[15px] leading-relaxed">{fill(scene)}</p>
            </li>
          ))}
        </ol>

        <figure className="flex flex-col gap-2 rounded-[18px] border-l-4 border-brand bg-card px-4 py-3">
          <figcaption className="text-[11px] font-black uppercase tracking-wider text-accent">Lines to try</figcaption>
          {game.lines.map((line) => (
            <blockquote key={line} className="text-[15px] font-bold leading-snug">“{fill(line)}”</blockquote>
          ))}
        </figure>

        <div className="rounded-[18px] bg-card px-4 py-3">
          <Label>Make it bigger</Label>
          <p className="mt-1 text-[15px] leading-relaxed">{fill(game.bigger)}</p>
        </div>

        {game.note && <p className="rounded-[18px] bg-warn-bg px-4 py-3 text-[14px] leading-relaxed text-warn">{game.note}</p>}

        <div className="flex flex-col gap-2 rounded-[18px] bg-t3 px-4 py-3.5">
          <p className="text-xs font-black uppercase tracking-wider text-accent">What it builds</p>
          <div className="flex flex-wrap gap-1.5">
            {game.builds.map((b) => <span key={b} className="rounded-full bg-card px-3 py-1 text-[13px] font-extrabold">{b}</span>)}
          </div>
          {game.story && <p className="mt-1 text-[14px] italic leading-relaxed">“{game.story}” <span className="not-italic text-muted">— a Nurture mum</span></p>}
        </div>

        <div className="mt-1 flex gap-2.5">
          <button onClick={() => dispatch({ type: 'toggleList', list: 'savedActivities', id: game.id })} aria-pressed={saved}
            className={`h-[52px] flex-1 rounded-2xl font-extrabold ${saved ? 'border-2 border-brand bg-t3 text-accent' : 'border-[1.5px] border-line bg-card'}`}>
            {saved ? 'Saved' : 'Save'}
          </button>
          {done ? (
            <span className="grid h-[52px] flex-[2] place-items-center rounded-2xl bg-t4 font-black">You played it together!</span>
          ) : (
            <button onClick={() => dispatch({ type: 'toggleList', list: 'doneActivities', id: game.id })}
              className="h-[52px] flex-[2] rounded-2xl bg-brand font-black text-white">We played it</button>
          )}
        </div>
      </div>
    </main>
  )
}
