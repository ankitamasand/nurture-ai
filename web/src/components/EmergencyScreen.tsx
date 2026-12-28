import { useEffect, useRef } from 'react'
import { EMERGENCY_NUMBERS } from '../lib/content'
import { Icon } from './Icon'

interface Props {
  question: string
  number: string
  childName: string
  onBack: () => void
}

/** Full-screen, high-contrast, and always red: it ignores night mode on purpose. */
export function EmergencyScreen({ question, number, childName, onBack }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
  }, [])
  const primary = EMERGENCY_NUMBERS.find((n) => n.number === number) ?? EMERGENCY_NUMBERS[0]
  const others = EMERGENCY_NUMBERS.filter((n) => n.number !== primary.number)

  return (
    <div role="alertdialog" aria-labelledby="emergency-title" className="fixed inset-0 z-50 flex justify-center bg-danger">
      <div className="flex w-full max-w-md flex-col overflow-y-auto px-6 pb-[max(22px,env(safe-area-inset-bottom))] pt-8 text-white">
        <Icon name="alert" size={44} strokeWidth={2} />
        <h1 id="emergency-title" ref={heading} tabIndex={-1} className="mt-3.5 text-[32px] font-black leading-tight outline-none">
          This may be an emergency
        </h1>
        <p className="mt-2.5 text-lg font-bold leading-snug">Call your local emergency number now.</p>
        <p className="mt-3.5 rounded-xl bg-[#9A1C13] px-3.5 py-2.5 text-sm leading-snug">You wrote: “{question}”</p>

        <a href={`tel:${primary.number}`}
          className="mt-5 flex h-[68px] items-center justify-center gap-3 rounded-[20px] bg-white text-[22px] font-black text-danger">
          <Icon name="phone" size={24} /> Call {primary.number}
        </a>
        <p className="mt-2 text-center text-[13px] text-[#FFE4E1]">{primary.place} · change it in Profile</p>

        <p className="mb-2 mt-5 text-[13px] font-extrabold text-[#FFE4E1]">Somewhere else?</p>
        <div className="grid grid-cols-3 gap-2">
          {others.map((n) => (
            <a key={n.number} href={`tel:${n.number}`}
              className="flex h-14 flex-col items-center justify-center rounded-[14px] border-[1.5px] border-[#F4A9A0]">
              <span className="text-lg font-black">{n.number}</span>
              <span className="text-[11px] text-[#FFE4E1]">{n.place}</span>
            </a>
          ))}
        </div>
        <p className="mt-5 text-[15px] leading-relaxed">
          Stay with {childName} and follow the operator's instructions. Nurture can't assess emergencies, so please don't wait for advice here.
        </p>
        <div className="min-h-6 flex-1" />
        <button onClick={onBack} className="h-12 rounded-2xl border-[1.5px] border-[#F4A9A0] font-extrabold">Back</button>
      </div>
    </div>
  )
}
