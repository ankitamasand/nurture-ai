import { useNavigate } from 'react-router'
import { useStore } from '../lib/useStore'
import { Avatar } from './Avatar'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

export function ChildSwitcher({ onClose }: { onClose: () => void }) {
  const { state, dispatch, child } = useStore()
  const navigate = useNavigate()
  return (
    <Sheet label="Switch child" onClose={onClose}>
      <h2 className="mb-3 mt-1 text-xl font-black">Who's this about?</h2>
      <div className="flex flex-col gap-2.5">
        {state.children.map((c) => {
          const active = c.id === child?.id
          return (
            <button key={c.id} aria-pressed={active}
              onClick={() => { dispatch({ type: 'setActiveChild', id: c.id }); onClose() }}
              className={`flex min-h-[68px] items-center gap-3 rounded-[20px] bg-soft px-3.5 py-2.5 text-left border-2 ${active ? 'border-brand' : 'border-transparent'}`}>
              <Avatar gender={c.gender} size={46} />
              <span className="flex flex-1 flex-col">
                <span className="font-black">{c.name || 'Your child'}</span>
                <span className="text-sm text-muted">{c.age} years old</span>
              </span>
              {active && <Icon name="check" size={24} strokeWidth={2.6} className="text-brand" />}
            </button>
          )
        })}
        <button onClick={() => { onClose(); navigate('/child/new') }}
          className="min-h-[52px] rounded-[20px] border-2 border-dashed border-line font-extrabold text-accent">
          Add another child
        </button>
      </div>
    </Sheet>
  )
}
