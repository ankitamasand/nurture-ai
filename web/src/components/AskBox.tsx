import { useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Icon } from './Icon'

interface Props {
  placeholder: string
  disabled?: boolean
  onAsk: (question: string) => void
  onVoice: () => void
  variant?: 'hero' | 'bar'
  id: string
}

// The hero box grows with the question, up to this height, then scrolls
const HERO_MAX_HEIGHT = 220

export function AskBox({ placeholder, disabled, onAsk, onVoice, variant = 'hero', id }: Props) {
  const [draft, setDraft] = useState('')
  const textRef = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const el = textRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, HERO_MAX_HEIGHT)}px`
  }, [draft])

  function send() {
    const q = draft.trim()
    if (!q || disabled) return
    onAsk(q)
    setDraft('')
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    send()
  }

  // Enter sends; Shift+Enter adds a line. Skip while an input method is composing (e.g. Japanese, Hindi)
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send()
    }
  }

  if (variant === 'hero') {
    return (
      <form onSubmit={submit} className="flex flex-col rounded-[26px] bg-card p-2 shadow-card focus-within:ring-2 focus-within:ring-brand/40">
        <label htmlFor={id} className="sr-only">Ask a question</label>
        <textarea id={id} ref={textRef} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown}
          placeholder={placeholder} rows={3} maxLength={2000} enterKeyHint="send"
          className="min-h-[96px] w-full resize-none bg-transparent px-3 pt-2.5 text-[17px] leading-relaxed text-ink outline-none placeholder:text-muted" />
        <div className="flex items-center gap-2">
          <span className="flex-1 px-3 text-xs font-bold text-muted">Big or small, ask anything</span>
          <button type="button" onClick={onVoice} aria-label="Ask by voice"
            className="grid size-12 shrink-0 place-items-center rounded-2xl bg-t3 text-accent">
            <Icon name="mic" />
          </button>
          <button type="submit" aria-label="Ask" disabled={disabled || !draft.trim()}
            className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand text-white disabled:opacity-40">
            <Icon name="send" strokeWidth={2.4} />
          </button>
        </div>
      </form>
    )
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <label htmlFor={id} className="sr-only">Ask a question</label>
      <input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} autoComplete="off"
        maxLength={2000} enterKeyHint="send"
        className="h-12 min-w-0 flex-1 rounded-full border-[1.5px] border-line bg-soft px-[18px] text-[15px] text-ink outline-none placeholder:text-muted focus:border-brand" />
      <button type="button" onClick={onVoice} aria-label="Ask by voice"
        className="grid size-12 shrink-0 place-items-center rounded-full bg-t3 text-accent">
        <Icon name="mic" />
      </button>
      <button type="submit" aria-label="Ask" disabled={disabled || !draft.trim()}
        className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-white disabled:opacity-40">
        <Icon name="send" strokeWidth={2.4} />
      </button>
    </form>
  )
}
