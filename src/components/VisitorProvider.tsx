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
  removeGoing as removeGoingAction,
  restoreGoing as restoreGoingAction,
  saveProfile,
  subscribeToEvent,
  unsubscribeFromEvent,
} from '@/app/(frontend)/actions/visitor'
import { visitorStore, type ServerVisitorState, type VisitorState } from '@/lib/local-store'
import type { GoingSummary } from '@/lib/types'
import type { Cancel, Profile } from '@/lib/validators'

import { ProfileDialog, type ProfileReason, type SegmentOption } from './ProfileDialog'
import { RemoveGoingDialog } from './RemoveGoingDialog'
import { ToastProvider, useToast, useToastActionRef } from './Toast'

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
  /**
   * Asks "Remove … from My events?" with a reason, then removes the RSVP and shows a
   * toast with Undo. Resolves true when removed, false on "Keep it".
   */
  requestRemove: (eventId: string, eventName: string) => Promise<boolean>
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
  // Remove confirmation: the event being removed (`n` remounts the dialog each time).
  const [removing, setRemoving] = useState<{ eventId: string; name: string; n: number } | null>(
    null,
  )
  const [removeOpen, setRemoveOpen] = useState(false)
  const removeResolve = useRef<((ok: boolean) => void) | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const toastActionRef = useToastActionRef()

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

  // Marking is optimistic; removing goes through the confirm dialog (requestRemove).
  const markGoing = useCallback(
    async (eventId: string): Promise<boolean> => {
      visitorStore.setGoing(eventId, true)
      const res = await markGoingAction({ eventId }).catch(() => null)
      if (!res?.ok) {
        visitorStore.setGoing(eventId, false)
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

  const settleRemove = useCallback((ok: boolean) => {
    removeResolve.current?.(ok)
    removeResolve.current = null
  }, [])

  const requestRemove = useCallback(
    (eventId: string, name: string): Promise<boolean> => {
      settleRemove(false)
      returnFocus.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      setRemoving((r) => ({ eventId, name, n: (r?.n ?? 0) + 1 }))
      setRemoveOpen(true)
      return new Promise<boolean>((resolve) => {
        removeResolve.current = resolve
      })
    },
    [settleRemove],
  )

  const undoRemove = useCallback(
    async (eventId: string, cancellationId: number) => {
      visitorStore.setGoing(eventId, true)
      const res = await restoreGoingAction({ eventId, cancellationId }).catch(() => null)
      if (!res?.ok) {
        visitorStore.setGoing(eventId, false)
        if (res && !res.ok && res.needProfile) visitorStore.forgetVisitor()
        toast(res && !res.ok ? res.error : FAILED)
        return
      }
      visitorStore.confirmGoing(res.going, eventId, res.summary.total)
      setSummaries((m) => ({ ...m, [eventId]: res.summary }))
      toast('Added back to your events.')
    },
    [toast],
  )

  const confirmRemove = useCallback(
    async (cancel: Cancel): Promise<string | null> => {
      if (!removing) return null
      const { eventId } = removing
      const res = await removeGoingAction({ eventId, ...cancel }).catch(() => null)
      if (!res?.ok) return res && !res.ok ? res.error : FAILED
      visitorStore.confirmGoing(res.going, eventId, res.summary.total)
      setSummaries((m) => ({ ...m, [eventId]: res.summary }))
      setRemoveOpen(false)
      settleRemove(true)
      const cancellationId = res.cancellationId
      toast(
        'Removed from your events',
        cancellationId === null
          ? undefined
          : {
              duration: 6000,
              action: { label: 'Undo', onClick: () => void undoRemove(eventId, cancellationId) },
            },
      )
      return null
    },
    [removing, settleRemove, toast, undoRemove],
  )

  const onRemoveOpenChange = useCallback(
    (open: boolean) => {
      setRemoveOpen(open)
      if (!open) settleRemove(false)
    },
    [settleRemove],
  )

  // Focus goes back to the button that opened the dialog; when that has gone
  // (the My events row disappears), to the toast's Undo button.
  const onRemoveCloseAutoFocus = useCallback(
    (e: Event) => {
      const back = returnFocus.current
      const target = back?.isConnected ? back : toastActionRef?.current
      if (!target) return
      e.preventDefault()
      target.focus()
    },
    [toastActionRef],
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
      markGoing,
      requestRemove,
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
      },
    }
  }, [state, ready, summaries, loadSummary, requireProfile, markGoing, requestRemove])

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
      {removing ? (
        <RemoveGoingDialog
          key={removing.n}
          eventName={removing.name}
          open={removeOpen}
          onOpenChange={onRemoveOpenChange}
          onConfirm={confirmRemove}
          onCloseAutoFocus={onRemoveCloseAutoFocus}
        />
      ) : null}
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
