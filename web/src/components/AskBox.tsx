import { useState, type FormEvent } from 'react'
import { Icon } from './Icon'

interface Props {
  placeholder: string
  disabled?: boolean
  onAsk: (question: string) => void
  onVoice: () => void
  variant?: 'hero' | 'bar'
  id: string
}

export function AskBox({ placeholder, disabled, onAsk, onVoice, variant = 'hero', id }: Props) {
  const [draft, setDraft] = useState('')

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const q = draft.trim()
    if (!q || disabled) return
    onAsk(q)
    setDraft('')
  }

  const hero = variant === 'hero'
  return (
    <form onSubmit={submit}
      className={hero ? 'flex gap-1.5 rounded-[22px] bg-card py-1.5 pl-[18px] pr-1.5 shadow-card' : 'flex items-center gap-2'}>
      <label htmlFor={id} className="sr-only">Ask a question</label>
      <input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} autoComplete="off"
        maxLength={2000} enterKeyHint="send"
        className={hero
          ? 'min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted'
          : 'h-12 min-w-0 flex-1 rounded-full border-[1.5px] border-line bg-soft px-[18px] text-[15px] text-ink outline-none placeholder:text-muted focus:border-brand'} />
      <button type="button" onClick={onVoice} aria-label="Ask by voice"
        className={`grid shrink-0 place-items-center bg-t3 text-accent ${hero ? 'size-[46px] rounded-2xl' : 'size-12 rounded-full'}`}>
        <Icon name="mic" />
      </button>
      <button type="submit" aria-label="Ask" disabled={disabled || !draft.trim()}
        className={`grid shrink-0 place-items-center bg-brand text-white disabled:opacity-40 ${hero ? 'size-[46px] rounded-2xl' : 'size-12 rounded-full'}`}>
        <Icon name="send" strokeWidth={2.4} />
      </button>
    </form>
  )
}
