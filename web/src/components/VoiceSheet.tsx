import { useEffect, useRef, useState } from 'react'
import { Illustration } from './Illustration'
import { Sheet } from './Sheet'

// Minimal types for the Web Speech API (not in TypeScript's DOM lib)
interface RecognitionResult { 0: { transcript: string }; isFinal: boolean }
interface RecognitionEvent { results: ArrayLike<RecognitionResult> }
interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: RecognitionEvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type RecognitionCtor = new () => Recognition

function getRecognition(): RecognitionCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

type Phase = 'listening' | 'stopped' | 'unsupported' | 'blocked'

export function VoiceSheet({ onClose, onAsk }: { onClose: () => void; onAsk: (text: string) => void }) {
  const [text, setText] = useState('')
  const [phase, setPhase] = useState<Phase>(() => (getRecognition() ? 'listening' : 'unsupported'))
  const recognition = useRef<Recognition | null>(null)

  useEffect(() => {
    const Ctor = getRecognition()
    if (!Ctor) return
    const rec = new Ctor()
    rec.lang = navigator.language || 'en-US'
    rec.interimResults = true
    rec.continuous = false
    rec.onresult = (e) => setText(Array.from(e.results).map((r) => r[0].transcript).join(' '))
    rec.onerror = (e) => setPhase(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'blocked' : 'stopped')
    rec.onend = () => setPhase((p) => (p === 'listening' ? 'stopped' : p))
    recognition.current = rec
    rec.start()
    return () => rec.abort()
  }, [])

  function listenAgain() {
    setText('')
    setPhase('listening')
    recognition.current?.start()
  }

  const canAsk = text.trim().length > 0
  return (
    <Sheet label="Ask by voice" onClose={onClose}>
      <div className="flex flex-col items-center gap-3 text-center">
        <Illustration name="voice" className="h-[104px] w-[150px]" />
        {phase === 'unsupported' && (
          <p className="text-[15px] leading-relaxed text-muted">Voice input isn't available in this browser. Try Chrome or Safari, or type your question instead.</p>
        )}
        {phase === 'blocked' && (
          <p className="text-[15px] leading-relaxed text-muted">Nurture needs permission to use the microphone. You can allow it in your browser's site settings.</p>
        )}
        {(phase === 'listening' || phase === 'stopped') && (
          <>
            <span className="text-sm font-black text-accent" aria-live="polite">{phase === 'listening' ? 'Listening…' : canAsk ? 'Is this right?' : "Didn't catch that"}</span>
            {phase === 'listening' && (
              <div aria-hidden="true" className="flex h-12 items-center gap-[5px]">
                {[0.2, 0.5, 0.8, 0.4, 1, 0.6, 0.3, 0.7, 0.45, 0.25].map((h, i) => (
                  <span key={i} className="w-1.5 rounded-full bg-brand"
                    style={{ height: `${h * 48}px`, animation: `pulse-bar 0.9s ease-in-out ${i * 0.08}s infinite` }} />
                ))}
              </div>
            )}
            <label htmlFor="voice-text" className="sr-only">What you said</label>
            <textarea id="voice-text" value={text} onChange={(e) => setText(e.target.value)} rows={2}
              placeholder="Your words appear here"
              className="w-full resize-none rounded-2xl bg-soft px-4 py-3 text-center text-lg font-extrabold leading-snug text-ink outline-none placeholder:text-muted placeholder:font-bold" />
          </>
        )}
        <div className="flex w-full gap-2.5">
          {phase === 'stopped' ? (
            <button onClick={listenAgain} className="h-[54px] flex-1 rounded-[18px] border-[1.5px] border-line font-extrabold">Try again</button>
          ) : (
            <button onClick={onClose} className="h-[54px] flex-1 rounded-[18px] border-[1.5px] border-line font-extrabold">Cancel</button>
          )}
          <button disabled={!canAsk} onClick={() => onAsk(text.trim())}
            className="h-[54px] flex-[1.4] rounded-[18px] bg-brand font-black text-white disabled:opacity-40">
            Ask this
          </button>
        </div>
      </div>
    </Sheet>
  )
}
