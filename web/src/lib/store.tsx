// App state, kept in the browser (localStorage) until the backend has users and a database.
// When that lands, this file is the one place that changes: actions become API calls.
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { ApiError, askNurture, type ChatResponse } from '../api/client'
import { guessTopic, type TopicKey } from './content'
import { StoreContext } from './useStore'

export type Gender = 'girl' | 'boy' | 'none'

export interface Child {
  id: string
  name: string
  gender: Gender
  age: number
}

export type Feedback = 'up' | 'down' | 'done'

export interface Turn {
  id: string
  question: string
  status: 'loading' | 'done' | 'error'
  response?: ChatResponse
  error?: string
  feedback?: Feedback
  emergencyDismissed?: boolean
}

export interface Thread {
  id: string
  childId: string
  title: string
  topic: TopicKey | null
  createdAt: number
  updatedAt: number
  turns: Turn[]
  /** The API's thread_id, set after the first answer. Follow-ups send it so the coach has the history. */
  serverId?: string
}

export interface State {
  onboarded: boolean
  children: Child[]
  activeChildId: string | null
  threads: Thread[]
  night: boolean
  emergencyNumber: string
  guideProgress: Record<string, number>
  savedActivities: string[]
  doneActivities: string[]
  savedBooks: string[]
  milestones: Record<string, Record<string, 'yes' | 'notyet'>>
}

const STORAGE_KEY = 'nurture:v1'

const initialState: State = {
  onboarded: false,
  children: [],
  activeChildId: null,
  threads: [],
  night: false,
  emergencyNumber: '112',
  guideProgress: {},
  savedActivities: [],
  doneActivities: [],
  savedBooks: [],
  milestones: {},
}

function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return initialState
    const saved = { ...initialState, ...JSON.parse(raw) } as State
    // A request can't survive a reload: mark anything still "loading" as interrupted
    saved.threads = saved.threads.map((t) => ({
      ...t,
      turns: t.turns.map((turn) =>
        turn.status === 'loading' ? { ...turn, status: 'error', error: 'This was interrupted. Try asking again.' } : turn,
      ),
    }))
    return saved
  } catch {
    return initialState
  }
}

export type Action =
  | { type: 'saveChild'; child: Child }
  | { type: 'removeChild'; id: string }
  | { type: 'setActiveChild'; id: string }
  | { type: 'finishOnboarding' }
  | { type: 'signOut' }
  | { type: 'startTurn'; threadId: string; childId: string; turn: Turn }
  | { type: 'updateTurn'; threadId: string; turnId: string; patch: Partial<Turn> }
  | { type: 'setServerId'; threadId: string; serverId: string }
  | { type: 'deleteThread'; id: string }
  | { type: 'clearThreads' }
  | { type: 'toggleNight' }
  | { type: 'setEmergencyNumber'; number: string }
  | { type: 'advanceGuide'; id: string }
  | { type: 'resetGuide'; id: string }
  | { type: 'toggleList'; list: 'savedActivities' | 'doneActivities' | 'savedBooks'; id: string }
  | { type: 'setMilestone'; childId: string; id: string; value: 'yes' | 'notyet' | null }
  | { type: 'resetAll' }

function updateThread(state: State, id: string, fn: (t: Thread) => Thread): State {
  return { ...state, threads: state.threads.map((t) => (t.id === id ? fn(t) : t)) }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'saveChild': {
      const exists = state.children.some((c) => c.id === action.child.id)
      return {
        ...state,
        children: exists ? state.children.map((c) => (c.id === action.child.id ? action.child : c)) : [...state.children, action.child],
        activeChildId: exists ? state.activeChildId : action.child.id,
      }
    }
    case 'removeChild': {
      const children = state.children.filter((c) => c.id !== action.id)
      return {
        ...state,
        children,
        threads: state.threads.filter((t) => t.childId !== action.id),
        activeChildId: state.activeChildId === action.id ? (children[0]?.id ?? null) : state.activeChildId,
      }
    }
    case 'setActiveChild':
      return { ...state, activeChildId: action.id }
    case 'finishOnboarding':
      return { ...state, onboarded: true }
    // No accounts yet: signing out returns to the welcome screen and keeps this device's data
    case 'signOut':
      return { ...state, onboarded: false }
    case 'startTurn': {
      const now = Date.now()
      const existing = state.threads.find((t) => t.id === action.threadId)
      if (existing) {
        return updateThread(state, action.threadId, (t) => ({ ...t, updatedAt: now, turns: [...t.turns, action.turn] }))
      }
      const thread: Thread = {
        id: action.threadId,
        childId: action.childId,
        title: action.turn.question,
        topic: guessTopic(action.turn.question),
        createdAt: now,
        updatedAt: now,
        turns: [action.turn],
      }
      return { ...state, threads: [thread, ...state.threads] }
    }
    case 'updateTurn':
      return updateThread(state, action.threadId, (t) => ({
        ...t,
        turns: t.turns.map((turn) => (turn.id === action.turnId ? { ...turn, ...action.patch } : turn)),
      }))
    case 'setServerId':
      return updateThread(state, action.threadId, (t) => ({ ...t, serverId: action.serverId }))
    case 'deleteThread':
      return { ...state, threads: state.threads.filter((t) => t.id !== action.id) }
    case 'clearThreads':
      return { ...state, threads: [] }
    case 'toggleNight':
      return { ...state, night: !state.night }
    case 'setEmergencyNumber':
      return { ...state, emergencyNumber: action.number }
    case 'advanceGuide':
      return { ...state, guideProgress: { ...state.guideProgress, [action.id]: (state.guideProgress[action.id] ?? 0) + 1 } }
    case 'resetGuide':
      return { ...state, guideProgress: { ...state.guideProgress, [action.id]: 0 } }
    case 'toggleList': {
      const list = state[action.list]
      return { ...state, [action.list]: list.includes(action.id) ? list.filter((x) => x !== action.id) : [...list, action.id] }
    }
    case 'setMilestone': {
      const current = { ...(state.milestones[action.childId] ?? {}) }
      if (action.value) current[action.id] = action.value
      else delete current[action.id]
      return { ...state, milestones: { ...state.milestones, [action.childId]: current } }
    }
    case 'resetAll':
      return initialState
  }
}

const newId = () => crypto.randomUUID()

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  // Latest state for callbacks that run after a dispatch (kept out of render on purpose)
  const stateRef = useRef(state)
  useLayoutEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  useEffect(() => {
    document.documentElement.dataset.theme = state.night ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.night ? '#15132A' : '#F5F3FB')
  }, [state.night])

  const child = state.children.find((c) => c.id === state.activeChildId) ?? state.children[0] ?? null

  const run = useCallback((threadId: string, turnId: string, question: string, age: number, serverId?: string) => {
    askNurture(question, age, serverId)
      .then((response) => {
        if (response.thread_id) dispatch({ type: 'setServerId', threadId, serverId: response.thread_id })
        dispatch({ type: 'updateTurn', threadId, turnId, patch: { status: 'done', response } })
      })
      .catch((err) => {
        const message = err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'
        dispatch({ type: 'updateTurn', threadId, turnId, patch: { status: 'error', error: message } })
      })
  }, [])

  const ask = useCallback(
    (question: string, threadId?: string) => {
      const s = stateRef.current
      const thread = threadId ? s.threads.find((t) => t.id === threadId) : undefined
      const owner = s.children.find((c) => c.id === (thread?.childId ?? s.activeChildId)) ?? s.children[0]
      const id = thread?.id ?? newId()
      const turn: Turn = { id: newId(), question, status: 'loading' }
      dispatch({ type: 'startTurn', threadId: id, childId: owner?.id ?? '', turn })
      run(id, turn.id, question, owner?.age ?? 3, thread?.serverId)
      return id
    },
    [run],
  )

  const retry = useCallback(
    (threadId: string, turnId: string) => {
      const s = stateRef.current
      const thread = s.threads.find((t) => t.id === threadId)
      const turn = thread?.turns.find((t) => t.id === turnId)
      if (!thread || !turn) return
      const owner = s.children.find((c) => c.id === thread.childId)
      dispatch({ type: 'updateTurn', threadId, turnId, patch: { status: 'loading', error: undefined } })
      run(threadId, turnId, turn.question, owner?.age ?? 3, thread.serverId)
    },
    [run],
  )

  const value = useMemo(() => ({ state, dispatch, child, ask, retry }), [state, child, ask, retry])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
