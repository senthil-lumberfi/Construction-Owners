'use client'

/**
 * Phase 1 visitor state in localStorage, like the prototype (same key, so picks
 * made in the prototype carry over). Phase 2 replaces the writes with server
 * actions + the httpOnly `visitor_id` cookie; the hook API stays the same.
 *
 * Implemented as an external store for useSyncExternalStore: the server snapshot
 * is always empty, so SSR markup is stable and the browser fills in after hydration.
 */
import type { Profile } from './validators'

export interface Subscription {
  eventId: string
  email: string
}

export interface VisitorState {
  me: Profile | null
  going: string[]
  /** Events whose planning guide the visitor downloaded ("Download the guide again"). */
  guides: string[]
  subs: Subscription[]
}

const KEY = 'co-events-2027'
const EMPTY: VisitorState = { me: null, going: [], guides: [], subs: [] }

let state: VisitorState = EMPTY
let loaded = false
const listeners = new Set<() => void>()

function read(): VisitorState {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return EMPTY
    type LegacySub = Subscription | { id: string; email: string }
    const v = JSON.parse(raw) as Omit<Partial<VisitorState>, 'subs'> & { subs?: LegacySub[] }
    return {
      me: v.me && typeof v.me === 'object' && 'email' in v.me ? (v.me as Profile) : null,
      going: Array.isArray(v.going) ? v.going.filter((x) => typeof x === 'string') : [],
      guides: Array.isArray(v.guides) ? v.guides.filter((x) => typeof x === 'string') : [],
      // The prototype stored subscriptions as { id, email }.
      subs: Array.isArray(v.subs)
        ? v.subs.map((s) => ('eventId' in s ? s : { eventId: s.id, email: s.email }))
        : [],
    }
  } catch {
    return EMPTY
  }
}

function write(next: VisitorState) {
  state = next
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Private mode or storage blocked: keep working in memory for this page view.
  }
  listeners.forEach((l) => l())
}

export const visitorStore = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        state = read()
        listener()
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', onStorage)
    }
  },
  getSnapshot(): VisitorState {
    if (!loaded) {
      loaded = true
      state = read()
    }
    return state
  },
  getServerSnapshot(): VisitorState {
    return EMPTY
  },
  setProfile(me: Profile) {
    write({ ...state, me })
  },
  addGoing(id: string) {
    if (!state.going.includes(id)) write({ ...state, going: [...state.going, id] })
  },
  removeGoing(id: string) {
    write({ ...state, going: state.going.filter((x) => x !== id) })
  },
  addGuide(id: string) {
    if (!state.guides.includes(id)) write({ ...state, guides: [...state.guides, id] })
  },
  removeSubscription(eventId: string) {
    write({ ...state, subs: state.subs.filter((s) => s.eventId !== eventId) })
  },
  addSubscription(sub: Subscription) {
    const subs = state.subs.filter((s) => s.eventId !== sub.eventId)
    write({ ...state, subs: [...subs, sub] })
  },
}
