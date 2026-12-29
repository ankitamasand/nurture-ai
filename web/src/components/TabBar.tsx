import { NavLink } from 'react-router'
import { Icon, type IconName } from './Icon'

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/explore', label: 'Explore', icon: 'explore' },
  { to: '/blogs', label: 'Blogs', icon: 'book' },
  { to: '/history', label: 'History', icon: 'chat' },
  { to: '/profile', label: 'Profile', icon: 'user' },
]

export function TabBar() {
  return (
    <nav aria-label="Main" className="sticky bottom-0 z-30 grid grid-cols-5 border-t border-line bg-card px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5">
      {TABS.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end={tab.to === '/'}
          className={({ isActive }) => `flex flex-col items-center gap-1 py-1 text-xs ${isActive ? 'font-black text-accent' : 'font-bold text-muted'}`}>
          {({ isActive }) => (
            <>
              <span className={`grid h-[30px] w-12 place-items-center rounded-full ${isActive ? 'bg-t3' : ''}`}>
                <Icon name={tab.icon} />
              </span>
              {tab.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
