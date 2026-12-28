import { useEffect, useRef, type ReactNode } from 'react'

/** Bottom sheet: closes on backdrop tap or Escape, and moves focus into itself while open. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    panel.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus()
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40 flex justify-center">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-[#141228]/55 cursor-default" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="animate-sheet absolute bottom-0 w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-[28px] bg-card px-5 pt-2.5 pb-[max(28px,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.2)] outline-none"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
        {children}
      </div>
    </div>
  )
}

export function SheetHeader({ title, onClose }: { title: ReactNode; onClose: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 min-w-0">{title}</div>
      <button onClick={onClose} aria-label="Close" className="-mr-2 grid size-11 place-items-center rounded-2xl hover:bg-soft">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>
  )
}
