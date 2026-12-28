import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Avatar } from '../components/Avatar'
import { BackButton } from '../components/BackButton'
import { type Gender } from '../lib/store'
import { useStore } from '../lib/useStore'

const GENDERS: [Gender, string][] = [['girl', 'Girl'], ['boy', 'Boy'], ['none', 'Rather not say']]
const AGES = [2, 3, 4, 5, 6]

export function ChildForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { state, dispatch } = useStore()
  const existing = state.children.find((c) => c.id === id)
  const onboarding = !state.onboarded

  const [name, setName] = useState(existing?.name ?? '')
  const [gender, setGender] = useState<Gender>(existing?.gender ?? 'none')
  const [age, setAge] = useState(existing?.age ?? 3)

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const child = { id: existing?.id ?? crypto.randomUUID(), name: name.trim(), gender, age }
    dispatch({ type: 'saveChild', child })
    if (!existing) dispatch({ type: 'setActiveChild', id: child.id })
    if (onboarding) {
      dispatch({ type: 'finishOnboarding' })
      navigate('/', { replace: true })
    } else {
      navigate(-1)
    }
  }

  function remove() {
    if (!existing) return
    const label = existing.name || 'this child'
    if (!window.confirm(`Remove ${label} and all of their conversations? This can't be undone.`)) return
    dispatch({ type: 'removeChild', id: existing.id })
    navigate('/profile', { replace: true })
  }

  const heading = onboarding ? 'Who are we nurturing?' : existing ? `About ${existing.name || 'your child'}` : 'Add a child'

  return (
    <main className="flex min-h-dvh flex-col px-6 pb-7 pt-4">
      <BackButton fallback={onboarding ? '/welcome' : '/profile'} className="-ml-2.5 hover:bg-soft" />
      <div className="mt-2 flex items-center gap-4">
        <Avatar gender={gender} size={96} />
        <div>
          <h1 className="text-[26px] font-black leading-tight">{heading}</h1>
          <p className="mt-1.5 text-sm leading-snug text-muted">So every answer, activity and book fits your child.</p>
        </div>
      </div>

      <form onSubmit={save} className="flex flex-1 flex-col">
        <label htmlFor="child-name" className="mt-6 text-sm font-extrabold">First name</label>
        <input id="child-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Maya"
          autoComplete="off" maxLength={40}
          className="mt-1.5 h-[52px] rounded-[14px] border-[1.5px] border-line bg-card px-4 text-base text-ink outline-none focus:border-brand" />

        <fieldset className="mt-6">
          <legend className="text-sm font-extrabold">Your child is a</legend>
          <div className="mt-1.5 flex gap-2">
            {GENDERS.map(([value, label]) => (
              <button type="button" key={value} onClick={() => setGender(value)} aria-pressed={gender === value}
                className={`h-[52px] flex-1 rounded-[14px] px-1.5 text-sm ${gender === value ? 'border-2 border-brand bg-t3 font-black text-accent' : 'border-[1.5px] border-line bg-card font-bold'}`}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="text-sm font-extrabold">Age in years</legend>
          <div className="mt-1.5 grid grid-cols-5 gap-2">
            {AGES.map((a) => (
              <button type="button" key={a} onClick={() => setAge(a)} aria-pressed={age === a}
                className={`h-[52px] rounded-[14px] text-base ${age === a ? 'border-2 border-brand bg-brand font-black text-white' : 'border-[1.5px] border-line bg-card font-bold'}`}>
                {a}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex-1 min-h-6" />
        <button type="submit" className="h-14 rounded-[18px] bg-brand text-[17px] font-extrabold text-white hover:bg-brand-dark">
          {onboarding ? 'Continue' : 'Save'}
        </button>
        {existing && state.children.length > 1 && (
          <button type="button" onClick={remove} className="mt-2 h-12 font-extrabold text-danger">Remove {existing.name || 'child'}</button>
        )}
      </form>
    </main>
  )
}
