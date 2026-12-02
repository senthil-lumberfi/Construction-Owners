'use client'

/**
 * Visitor context: server-backed visitor state, the profile gate and toasts.
 * `requireProfile()` opens the "Tell us who you are" dialog when the server has no
 * visitor for this browser yet and resolves true once it is saved, so the original
 * action ("I'm going", "Download event guide") continues (spec §4a, §7a).
 *
 * Pages are statically cached, so per-visitor details (going marks, live counts,
 * the Insights link) come from `/api/visitor` after hydration.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type { ReactNode } from 'react'

import {
  markGoing as markGoingAction,
  recordGuideDownload,
  saveProfile,
  subscribeToEvent,
  unmarkGoing as unmarkGoingAction,
  unsubscribeFromEvent,
} from '@/app/(frontend)/actions/visitor'
import { visitorStore, type ServerVisitorState, type VisitorState } from '@/lib/local-store'
import type { GoingSummary } from '@/lib/types'
import type { Profile } from '@/lib/validators'

import { ProfileDialog, type ProfileReason, type SegmentOption } from './ProfileDialog'
import { ToastProvider, useToast } from './Toast'

interface VisitorContextValue extends VisitorState {
  /** False until the browser has hydrated. */
  ready: boolean
  isGoing: (eventId: string) => boolean
  /** Going total for an event including this visitor's pending pick. */
  goingCount: (eventId: string) => number
  /** Live "Who's going" summary when fetched or updated in this session. */
  summaryFor: (eventId: string) => GoingSummary | null
  /** Amount to add to a server summary for this visitor's not-yet-confirmed pick. */
  pendingDelta: (eventId: string) => number
  loadSummary: (eventId: string) => void
  isSubscribed: (eventId: string) => boolean
  requireProfile: (reason?: ProfileReason) => Promise<boolean>
  markGoing: (eventId: string) => Promise<boolean>
  unmarkGoing: (eventId: string) => Promise<boolean>
  subscribe: (eventId: string, email: string, website?: string) => Promise<string | null>
  unsubscribe: (eventId: string) => Promise<void>
  /** Email the visitor last used to subscribe (prefills the next form). */
  subscriptionFor: (eventId: string) => string | null
  markGuideDownloaded: (eventId: string) => void
}

const VisitorContext = createContext<VisitorContextValue | null>(null)

export function useVisitor(): VisitorContextValue {
  const v = useContext(VisitorContext)
  if (!v) throw new Error('useVisitor must be used inside <VisitorProvider>')
  return v
}

const noopSubscribe = () => () => {}
const FAILED = 'Something went wrong. Please try again.'

function VisitorStateProvider({
  children,
  segments,
}: {
  children: ReactNode
  segments: SegmentOption[]
}) {
  const state = useSyncExternalStore(
    visitorStore.subscribe,
    visitorStore.getSnapshot,
    visitorStore.getServerSnapshot,
  )
  // true only on the client after hydration
  const ready = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
  const toast = useToast()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [reason, setReason] = useState<ProfileReason>('going')
  const [summaries, setSummaries] = useState<Record<string, GoingSummary>>({})
  const pending = useRef<((ok: boolean) => void) | null>(null)

  // Load the server-side state once per page load.
  useEffect(() => {
    let cancelled = false
    fetch('/api/visitor', { cache: 'no-store', credentials: 'same-origin' })
      .then((r) => (r.ok ? (r.json() as Promise<ServerVisitorState>) : null))
      .then((s) => {
        if (s && !cancelled) visitorStore.sync(s)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const settle = useCallback((ok: boolean) => {
    pending.current?.(ok)
    pending.current = null
  }, [])

  const requireProfile = useCallback(
    async (why: ProfileReason = 'going'): Promise<boolean> => {
      const s = visitorStore.getSnapshot()
      if (s.known) return true
      // A profile saved in this browser but no cookie (cleared or expired): restore it.
      if (s.me) {
        const res = await saveProfile({ profile: s.me })
        if (res.ok) {
          visitorStore.setProfile(s.me)
          return true
        }
      }
      settle(false)
      setReason(why)
      setDialogOpen(true)
      return new Promise<boolean>((resolve) => {
        pending.current = resolve
      })
    },
    [settle],
  )

  const onSubmit = useCallback(
    async (profile: Profile, website: string) => {
      const res = await saveProfile({ profile, website })
      if (!res.ok) {
        toast(res.error)
        return
      }
      visitorStore.setProfile(profile)
      setDialogOpen(false)
      settle(true)
    },
    [settle, toast],
  )

  const onOpenChange = useCallback(
    (open: boolean) => {
      setDialogOpen(open)
      if (!open) settle(false)
    },
    [settle],
  )

  const toggleGoing = useCallback(
    async (eventId: string, on: boolean): Promise<boolean> => {
      visitorStore.setGoing(eventId, on)
      const res = on
        ? await markGoingAction({ eventId }).catch(() => null)
        : await unmarkGoingAction({ eventId }).catch(() => null)
      if (!res?.ok) {
        visitorStore.setGoing(eventId, !on)
        if (res && !res.ok && res.needProfile) visitorStore.forgetVisitor()
        toast(res && !res.ok ? res.error : FAILED)
        return false
      }
      visitorStore.confirmGoing(res.going, eventId, res.summary.total)
      setSummaries((m) => ({ ...m, [eventId]: res.summary }))
      return true
    },
    [toast],
  )

  const loadSummary = useCallback((eventId: string) => {
    fetch(`/api/going/${encodeURIComponent(eventId)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<GoingSummary>) : null))
      .then((s) => {
        if (s) setSummaries((m) => ({ ...m, [eventId]: s }))
      })
      .catch(() => {})
  }, [])

  const value = useMemo<VisitorContextValue>(() => {
    const delta = (id: string) =>
      (state.going.includes(id) ? 1 : 0) - (state.serverGoing.includes(id) ? 1 : 0)
    return {
      ...state,
      ready,
      isGoing: (id) => state.going.includes(id),
      goingCount: (id) => Math.max(0, (state.counts[id] ?? 0) + delta(id)),
      summaryFor: (id) => summaries[id] ?? null,
      pendingDelta: delta,
      loadSummary,
      isSubscribed: (id) => state.subs.some((s) => s.eventId === id),
      requireProfile,
      markGoing: (id) => toggleGoing(id, true),
      unmarkGoing: (id) => toggleGoing(id, false),
      subscribe: async (eventId, email, website) => {
        const res = await subscribeToEvent({ eventId, email, website }).catch(() => null)
        if (!res?.ok) return res?.error ?? FAILED
        visitorStore.addSubscription({ eventId, email, token: res.token })
        return null
      },
      unsubscribe: async (eventId) => {
        const token = state.subs.find((s) => s.eventId === eventId)?.token ?? ''
        visitorStore.removeSubscription(eventId)
        await unsubscribeFromEvent({ eventId, token }).catch(() => null)
      },
      subscriptionFor: (eventId) => state.subs.find((s) => s.eventId === eventId)?.email ?? null,
      markGuideDownloaded: (eventId) => {
        visitorStore.addGuide(eventId)
        void recordGuideDownload({ eventId }).catch(() => null)
      },
    }
  }, [state, ready, summaries, loadSummary, requireProfile, toggleGoing])

  return (
    <VisitorContext.Provider value={value}>
      {children}
      <ProfileDialog
        open={dialogOpen}
        reason={reason}
        onOpenChange={onOpenChange}
        onSubmit={onSubmit}
        segments={segments}
      />
    </VisitorContext.Provider>
  )
}

export function VisitorProvider({
  children,
  segments,
}: {
  children: ReactNode
  segments: SegmentOption[]
}) {
  return (
    <ToastProvider>
      <VisitorStateProvider segments={segments}>{children}</VisitorStateProvider>
    </ToastProvider>
  )
}

export { useToast }
