'use client'

/**
 * Visitor state in the browser. The server (visitor cookie + database) is the source
 * of truth; localStorage keeps a copy so the going marks and profile show instantly
 * on the next visit, before `/api/visitor` answers.
 *
 * Implemented as an external store for useSyncExternalStore: the server snapshot
 * is always empty, so SSR markup is stable and the browser fills in after hydration.
 */
import type { DeviceEmail, DeviceState } from './types'
import type { Profile } from './validators'

export interface Subscription {
  eventId: string
  email: string
  /** Turns the alert off again (returned by the subscribe action). */
  token?: string
}

export interface VisitorState {
  /** Prefill for the RSVP popup: the newest RSVP's details on this device. */
  me: Profile | null
  /** Events any email on this device is going to. */
  going: string[]
  /** Event id → the device emails (visitor ids) going to it. */
  goingBy: Record<string, string[]>
  /** Emails used on this device, masked (n***@gmail.com), most recent first. */
  emails: DeviceEmail[]
  /** Events whose planning guide the visitor downloaded ("Download the guide again"). */
  guides: string[]
  subs: Subscription[]
  /* ---- from the server (not stored) ---- */
  /** Event id → visitor id → the site each RSVP was made on (from the server). */
  sites: Record<string, Record<string, string>>
  /** True once /api/visitor has answered. */
  synced: boolean
  /** The server has a visitor record for this browser's cookie. */
  known: boolean
  /** Going ids the last server answer included (counts already contain these). */
  serverGoing: string[]
  /** Live going totals per event id. */
  counts: Record<string, number>
  /** Signed in to the admin. */
  staff: boolean
}

const KEY = 'co-events-2027'
const EMPTY: VisitorState = {
  me: null,
  going: [],
  goingBy: {},
  emails: [],
  guides: [],
  subs: [],
  sites: {},
  synced: false,
  known: false,
  serverGoing: [],
  counts: {},
  staff: false,
}
const isNumericId = (x: unknown): x is string => typeof x === 'string' && /^\d+$/.test(x)

let state: VisitorState = EMPTY
let loaded = false
const listeners = new Set<() => void>()

function read(): VisitorState {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return EMPTY
    const v = JSON.parse(raw) as Partial<VisitorState>
    return {
      ...EMPTY,
      me: v.me && typeof v.me === 'object' && 'email' in v.me ? (v.me as Profile) : null,
      // Ids are database ids; older entries (event slugs) are dropped.
      going: Array.isArray(v.going) ? v.going.filter(isNumericId) : [],
      goingBy: readGoingBy(v.goingBy),
      emails: Array.isArray(v.emails)
        ? v.emails.filter(
            (e) => e && isNumericId(e.id) && typeof e.masked === 'string' && e.masked.length < 80,
          )
        : [],
      guides: Array.isArray(v.guides) ? v.guides.filter(isNumericId) : [],
      subs: Array.isArray(v.subs)
        ? v.subs.filter((s) => s && isNumericId(s.eventId) && typeof s.email === 'string')
        : [],
    }
  } catch {
    return EMPTY
  }
}

function readGoingBy(v: unknown): Record<string, string[]> {
  if (!v || typeof v !== 'object') return {}
  const out: Record<string, string[]> = {}
  for (const [k, ids] of Object.entries(v as Record<string, unknown>)) {
    if (isNumericId(k) && Array.isArray(ids)) out[k] = ids.filter(isNumericId)
  }
  return out
}

function write(next: VisitorState) {
  state = next
  try {
    window.localStorage.setItem(KEY, JSON.stringify(pickStored(next)))
  } catch {
    // Private mode or storage blocked: keep working in memory for this page view.
  }
  listeners.forEach((l) => l())
}

export interface ServerVisitorState extends DeviceState {
  profile: Profile | null
  counts: Record<string, number>
  staff: boolean
}

export const visitorStore = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        state = { ...state, ...pickStored(read()) }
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
  /** Apply the /api/visitor answer. Without a server visitor, the going list is empty. */
  sync(s: ServerVisitorState) {
    const cur = visitorStore.getSnapshot()
    write({
      ...cur,
      me: s.profile ?? cur.me,
      going: s.going,
      goingBy: s.goingBy,
      emails: s.emails,
      sites: s.sites ?? {},
      serverGoing: s.going,
      counts: s.counts,
      staff: s.staff,
      known: Boolean(s.profile),
      synced: true,
    })
  },
  setProfile(me: Profile) {
    write({ ...state, me, known: true })
  },
  /** The server no longer knows this browser (cookie gone): ask again next time. */
  forgetVisitor() {
    write({ ...state, known: false })
  },
  /** "Forget this device": no prefill, no emails, no going marks on this device. */
  forgetDevice() {
    write({
      ...state,
      me: null,
      going: [],
      goingBy: {},
      emails: [],
      sites: {},
      serverGoing: [],
      known: false,
    })
  },
  /** Optimistic toggle before the server answers. */
  setGoing(id: string, on: boolean) {
    const going = state.going.filter((x) => x !== id)
    write({ ...state, going: on ? [...going, id] : going })
  },
  /** Server-confirmed device state plus the fresh total for one event. */
  confirmGoing(device: DeviceState, eventId: string, total: number) {
    write({
      ...state,
      going: device.going,
      goingBy: device.goingBy,
      emails: device.emails,
      sites: device.sites ?? {},
      serverGoing: device.going,
      counts: { ...state.counts, [eventId]: total },
    })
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

function pickStored(s: VisitorState) {
  const { me, going, goingBy, emails, guides, subs } = s
  return { me, going, goingBy, emails, guides, subs }
}
