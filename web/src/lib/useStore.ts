import { createContext, useContext } from 'react'
import type { Action, Child, State } from './store'

export interface Store {
  state: State
  dispatch: (action: Action) => void
  child: Child | null
  /** Ask a question, in an existing conversation or a new one. Returns the conversation id. */
  ask: (question: string, threadId?: string) => string
  retry: (threadId: string, turnId: string) => void
}

export const StoreContext = createContext<Store | null>(null)

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used inside StoreProvider')
  return store
}
