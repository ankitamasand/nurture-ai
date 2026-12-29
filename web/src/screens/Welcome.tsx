import { Link, useNavigate } from 'react-router'
import { WelcomeHero } from '../components/WelcomeHero'
import { useStore } from '../lib/useStore'

export function Welcome() {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  // After signing out, this device still has the family's profiles
  const saved = state.children.length > 0

  function continueBack() {
    dispatch({ type: 'finishOnboarding' })
    navigate('/', { replace: true })
  }
  function startFresh() {
    if (!window.confirm('Start fresh? This deletes the children’s profiles and conversations saved on this device.')) return
    dispatch({ type: 'resetAll' })
    navigate('/child/new')
  }

  return (
    <main className="flex min-h-dvh flex-col">
      <div className="h-[52vh] min-h-[300px] max-h-[470px] shrink-0 overflow-hidden rounded-b-[44px] bg-hero">
        <WelcomeHero />
      </div>
      <div className="flex flex-1 flex-col px-7 pb-7 pt-6">
        <h1 className="text-[31px] font-black leading-tight tracking-tight">Little moments, big questions</h1>
        <p className="mt-2.5 text-base leading-relaxed text-muted">
          Gentle, trusted answers, activities and books for parents of 2 to 6 year olds.
        </p>
        <ul className="mt-5 space-y-2 text-[15px] font-bold">
          <li className="flex gap-2.5"><span className="text-brand">✓</span>Advice links to the CDC, AAP or NHS page it came from</li>
          <li className="flex gap-2.5"><span className="text-brand">✓</span>Health worries are sent to a doctor, not guessed at</li>
          <li className="flex gap-2.5"><span className="text-brand">✓</span>Your family's details stay on this device</li>
        </ul>
        <div className="flex-1" />
        {saved ? (
          <>
            <button onClick={continueBack}
              className="mt-6 flex h-14 items-center justify-center rounded-[18px] bg-brand text-[17px] font-extrabold text-white hover:bg-brand-dark">
              Continue as before
            </button>
            <button onClick={startFresh} className="mt-2 flex h-12 items-center justify-center rounded-[18px] font-extrabold text-accent">
              Start fresh
            </button>
          </>
        ) : (
          <Link to="/child/new"
            className="mt-6 flex h-14 items-center justify-center rounded-[18px] bg-brand text-[17px] font-extrabold text-white hover:bg-brand-dark">
            Get started
          </Link>
        )}
      </div>
    </main>
  )
}
