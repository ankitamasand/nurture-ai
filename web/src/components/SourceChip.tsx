export function SourceChip({ label, ariaLabel, onClick }: { label: string; ariaLabel: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={ariaLabel}
      className="ml-1 inline-flex h-[26px] items-center rounded-full border-[1.5px] border-line bg-chip px-2.5 align-[1px] text-xs font-black text-accent hover:border-brand">
      {label}
    </button>
  )
}
