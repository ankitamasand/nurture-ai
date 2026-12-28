import { Illustration } from './Illustration'

export function ConcernCard({ childName, pronoun, onEmergency }: { childName: string; pronoun: string; onEmergency: () => void }) {
  return (
    <div className="animate-rise overflow-hidden rounded-[22px_22px_22px_6px] bg-card shadow-card">
      <div className="flex h-[120px] items-center justify-center bg-t5">
        <Illustration name="t_concern" className="size-24" />
      </div>
      <div className="flex flex-col gap-2.5 p-4">
        <h3 className="text-lg font-black text-warn">Worth checking with a doctor</h3>
        <p className="text-[15px] leading-relaxed">
          This sounds like something {childName}’s doctor should hear about. Nurture can’t assess or diagnose, but here’s how to get ready for the call.
        </p>
        <div className="flex flex-col gap-1.5 rounded-2xl bg-warn-bg p-3.5">
          <p className="text-xs font-black uppercase tracking-wider text-warn">Have ready for the call</p>
          {['When you first noticed it and how it has changed since', 'Other changes: eating, drinking, sleep, energy, mood', 'Any medicines given, with times and amounts'].map((t) => (
            <p key={t} className="flex gap-2 text-sm leading-snug"><span className="font-black text-[#C2522B]">·</span>{t}</p>
          ))}
          <p className="mt-2 text-xs font-black uppercase tracking-wider text-warn">Questions to ask</p>
          {[`Should ${pronoun} be seen, and how soon?`, 'Which signs mean I should get urgent care?', 'What can I do at home in the meantime?'].map((t) => (
            <p key={t} className="flex gap-2 text-sm leading-snug"><span className="font-black text-[#C2522B]">·</span>{t}</p>
          ))}
        </div>
        <button onClick={onEmergency} className="min-h-11 self-start text-left text-sm font-extrabold text-[#E5484D] underline">
          Seems very unwell right now? Get emergency help
        </button>
      </div>
    </div>
  )
}
