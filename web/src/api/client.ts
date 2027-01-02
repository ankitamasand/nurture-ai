// Mirrors ChatRequest / ChatResponse / Source in app/api/main.py. Keep the two in sync.
/** off_topic: not a parenting question ("what is your name?", "thanks"); the reply is a fixed message */
export type Category = 'general' | 'professional_concern' | 'emergency' | 'off_topic'

export interface Source {
  id: string
  title: string
  publisher: string
  age_group: string
  url: string
  excerpt: string
}

/** The coach's answer as structure: every point carries the IDs of the sources behind it */
export interface AnswerParts {
  intro: string
  points: { text: string; source_ids: string[] }[]
  ideas: string[]
  limits: string | null
  /** Up to 2 questions the parent might ask next, written by the coach. Missing in older replies */
  follow_ups?: string[]
}

export interface ChatResponse {
  /** Server-side conversation id: send it back with follow-ups so Nurture remembers the conversation */
  thread_id: string
  /** Markdown, always present */
  answer: string
  /** Null for concern/emergency replies, when the coach fell back to free text, and in older saved threads */
  answer_parts?: AnswerParts | null
  category: Category
  sources: Source[]
  /** Activities the coach's find_activities tool picked, best first. Missing in older saved threads */
  activity_ids?: string[]
  /** Books the recommend_books tool picked (ids in content/curated/books.json); missing on older replies */
  book_ids?: string[]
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
