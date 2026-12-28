import { Link } from 'react-router'
import { WelcomeHero } from '../components/WelcomeHero'

export function Welcome() {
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
          <li className="flex gap-2.5"><span className="text-brand">✓</span>Every tip links to the CDC or AAP page it came from</li>
          <li className="flex gap-2.5"><span className="text-brand">✓</span>Health worries are sent to a doctor, not guessed at</li>
          <li className="flex gap-2.5"><span className="text-brand">✓</span>Your family's details stay on this device</li>
        </ul>
        <div className="flex-1" />
        <Link to="/child/new"
          className="mt-6 flex h-14 items-center justify-center rounded-[18px] bg-brand text-[17px] font-extrabold text-white hover:bg-brand-dark">
          Get started
        </Link>
      </div>
    </main>
  )
}
