// Mirrors ChatRequest / ChatResponse / Source in app/api/main.py. Keep the two in sync.
export type Category = 'general' | 'professional_concern' | 'emergency'

export interface Source {
  id: string
  title: string
  publisher: string
  age_group: string
  url: string
  excerpt: string
}

export interface ChatResponse {
  /** Server-side conversation id: send it back with follow-ups so Nurture remembers the conversation */
  thread_id: string
  answer: string
  category: Category
  sources: Source[]
}

export class ApiError extends Error {}

/** The only place the app talks to the backend. Components never call fetch directly. */
export async function askNurture(
  question: string,
  childAge: number,
  threadId?: string,
  signal?: AbortSignal,
): Promise<ChatResponse> {
  let res: Response
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, child_age: `${childAge} years`, thread_id: threadId ?? null }),
      signal,
    })
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    throw new ApiError("Can't reach Nurture right now. Check your connection and try again.")
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null)
    // 503 sends a friendly string; 422 (validation) sends a list that isn't meant for people
    const message =
      typeof body?.detail === 'string' ? body.detail : 'Something went wrong. Please try again.'
    throw new ApiError(message)
  }
  return res.json()
}
