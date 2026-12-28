import { useEffect, useState } from 'react'
import { Illustration } from './Illustration'

// The API doesn't stream progress yet, so this shows what happens without pretending to know
// which step is running. Once the backend streams graph steps (SSE), show the real step here.
export function ThinkingCard() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 12_000)
    return () => clearTimeout(t)
  }, [])

  return (
    <div role="status" className="animate-rise flex w-[92%] items-center gap-3.5 self-start rounded-[22px_22px_22px_6px] bg-card p-4 shadow-card">
      <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-hero">
        <Illustration name="history" className="h-10 w-12" />
      </span>
      <div className="flex flex-col gap-1">
        <span className="flex items-center gap-2 font-black">
          <span className="size-4 animate-spin rounded-full border-[3px] border-brand border-r-[#DCD6FA]" aria-hidden="true" />
          Finding a trusted answer…
        </span>
        <span className="text-[13px] leading-snug text-muted">
          {slow ? 'Still working. Careful answers can take up to 30 seconds.' : 'Checking for safety concerns, then searching CDC and AAP guidance.'}
        </span>
      </div>
    </div>
  )
}
