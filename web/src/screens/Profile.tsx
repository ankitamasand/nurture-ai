import { Link, useNavigate } from 'react-router'
import { Avatar } from '../components/Avatar'
import { Illustration } from '../components/Illustration'
import { EMERGENCY_NUMBERS } from '../lib/content'
import { useStore } from '../lib/useStore'

function Switch({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={onToggle}
      className={`flex h-8 w-[52px] shrink-0 rounded-full p-[3px] transition-colors ${on ? 'justify-end bg-brand' : 'justify-start bg-[#C9C3DD]'}`}>
      <span className="size-[26px] rounded-full bg-white shadow" />
    </button>
  )
}

const sectionTitle = 'mt-2.5 text-[13px] font-black uppercase tracking-wider text-muted'

export function Profile() {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()

  function clearConversations() {
    if (window.confirm('Delete all conversations? This can’t be undone.')) dispatch({ type: 'clearThreads' })
  }
  function signOut() {
    dispatch({ type: 'signOut' })
    navigate('/welcome', { replace: true })
  }
  function resetApp() {
    if (!window.confirm('Delete everything Nurture has saved on this device, including your children’s profiles?')) return
    dispatch({ type: 'resetAll' })
    navigate('/welcome', { replace: true })
  }

  return (
    <main className="flex flex-col gap-3 px-5 pb-6 pt-5">
      <h1 className="text-[28px] font-black">Profile</h1>
      <div className="flex h-[130px] shrink-0 items-center justify-center overflow-hidden rounded-[22px] bg-t5">
        <Illustration name="profile" className="h-[130px] w-[180px]" />
      </div>

      <h2 className={sectionTitle}>Children</h2>
      {state.children.map((c) => (
        <div key={c.id} className="flex items-center gap-3 rounded-[20px] bg-card px-3.5 py-3">
          <Avatar gender={c.gender} size={48} />
          <div className="flex flex-1 flex-col">
            <span className="font-black">{c.name || 'Your child'}</span>
            <span className="text-[13px] text-muted">{c.gender === 'girl' ? 'Girl' : c.gender === 'boy' ? 'Boy' : 'Child'} · {c.age} years old</span>
          </div>
          <Link to={`/child/${c.id}`} className="flex h-11 items-center rounded-full border-[1.5px] border-line px-4 text-[13px] font-extrabold">Edit</Link>
        </div>
      ))}
      <Link to="/child/new" className="flex min-h-[52px] items-center justify-center rounded-[20px] border-2 border-dashed border-line font-extrabold text-accent">
        Add another child
      </Link>

      <h2 className={sectionTitle}>Settings</h2>
      <div className="flex flex-col rounded-[20px] bg-card">
        <div className="flex min-h-[60px] items-center gap-3 border-b border-line px-4">
          <span className="flex flex-1 flex-col"><span className="font-bold">Night mode</span><span className="text-xs text-muted">Easier on the eyes at 2am</span></span>
          <Switch on={state.night} label="Night mode" onToggle={() => dispatch({ type: 'toggleNight' })} />
        </div>
        <label className="flex min-h-[60px] items-center gap-3 px-4">
          <span className="flex flex-1 flex-col"><span className="font-bold">Emergency number</span><span className="text-xs text-muted">Shown first in an emergency</span></span>
          <select value={state.emergencyNumber} onChange={(e) => dispatch({ type: 'setEmergencyNumber', number: e.target.value })}
            className="h-10 rounded-xl border-[1.5px] border-line bg-soft px-2 text-sm font-bold text-ink">
            {EMERGENCY_NUMBERS.map((n) => <option key={n.number} value={n.number}>{n.number} · {n.place}</option>)}
          </select>
        </label>
      </div>

      <h2 className={sectionTitle}>Your data</h2>
      <p className="-mt-1 text-[13px] leading-snug text-muted">
        Accounts aren't built yet, so everything is saved in this browser only. Questions are sent to the Nurture server to be answered.
      </p>
      <div className="flex flex-col rounded-[20px] bg-card">
        <button onClick={clearConversations} className="min-h-14 border-b border-line px-4 text-left font-bold">Delete all conversations</button>
        <button onClick={resetApp} className="min-h-14 px-4 text-left font-extrabold text-[#E5484D]">Delete everything and start over</button>
      </div>

      <button onClick={signOut} className="mt-2 flex min-h-14 items-center justify-center rounded-[20px] border-[1.5px] border-line bg-card font-extrabold">
        Sign out
      </button>
      <p className="-mt-1 text-center text-xs text-muted">Your children and conversations stay saved in this browser.</p>
    </main>
  )
}
