'use client'

/**
 * Visitor context: server-backed visitor state, the RSVP popup, the profile gate
 * and toasts. `openRsvp()` opens the "Tell us who you are" popup for every
 * "I'm going" (prefilled from the newest RSVP on this device); the RSVP goes to the
 * email typed there. `requireProfile()` opens the same popup for a guide download
 * only when the server has no visitor for this browser yet (spec §4a, §7a).
 * A device can use several emails; going state covers all of them.
 *
 * Pages are statically cached, so per-visitor details (going marks, live counts,
 * the Insights link) come from `/api/visitor` after hydration.
 */
import { useTranslations } from 'next-intl'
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
  forgetDevice as forgetDeviceAction,
  markGoing as markGoingAction,
  removeGoing as removeGoingAction,
  restoreGoing as restoreGoingAction,
  saveProfile,
  subscribeToEvent,
  unsubscribeFromEvent,
} from '@/app/(frontend)/actions/visitor'
import { visitorStore, type ServerVisitorState, type VisitorState } from '@/lib/local-store'
import { shortName } from '@/lib/format'
import type { DeviceEmail, GoingSummary } from '@/lib/types'
import type { Cancel, Profile } from '@/lib/validators'
import { needsExpressConsent } from '@/lib/consent'
import { useErrorText } from '@/lib/use-error-text'
import { useCurrentLocale } from '@/lib/use-routes'

import {
  ProfileDialog,
  type DialogMessage,
  type ProfileReason,
  type SegmentOption,
} from './ProfileDialog'
import { RemoveGoingDialog } from './RemoveGoingDialog'
import { ToastProvider, useToast, useToastActionRef } from './Toast'

interface VisitorContextValue extends VisitorState {
  /** False until the browser has hydrated. */
  ready: boolean
  isGoing: (eventId: string) => boolean
  /** Device emails (visitor ids) going to an event. */
  goingEmails: (eventId: string) => string[]
  /** Going total for an event including this visitor's pending pick. */
  goingCount: (eventId: string) => number
  /** Live "Who's going" summary when fetched or updated in this session. */
  summaryFor: (eventId: string) => GoingSummary | null
  /** Amount to add to a server summary for this visitor's not-yet-confirmed pick. */
  pendingDelta: (eventId: string) => number
  loadSummary: (eventId: string) => void
  isSubscribed: (eventId: string) => boolean
  requireProfile: (reason?: ProfileReason) => Promise<boolean>
  /** "I'm going": the RSVP popup. Resolves true once an RSVP was added. */
  openRsvp: (eventId: string, eventName: string) => Promise<boolean>
  /**
   * Asks "Remove … from My events?" with a reason, then removes one email's RSVP
   * (`visitorId`, or the one chosen in the dialog) and shows a toast with Undo.
   * Resolves true when removed, false on "Keep it".
   */
  requestRemove: (eventId: string, eventName: string, visitorId?: string) => Promise<boolean>
  /** Clears the device cookie (RSVPs and emails stay). Resolves true when done. */
  forgetDevice: () => Promise<boolean>
  /** `consent`: the Canada site's CASL box. Resolves to an error message, or null. */
  subscribe: (
    eventId: string,
    email: string,
    website?: string,
    consent?: boolean,
  ) => Promise<string | null>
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

function VisitorStateProvider({
  children,
  segments,
}: {
  children: ReactNode
  segments: SegmentOption[]
}) {
  const t = useTranslations('visitor')
  const FAILED = t('failed')
  const errorText = useErrorText()
  const locale = useCurrentLocale()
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
  // Remounts the profile dialog on every open (fresh form and prefill).
  const [dialogKey, setDialogKey] = useState(0)
  const [reason, setReason] = useState<ProfileReason>('going')
  const [summaries, setSummaries] = useState<Record<string, GoingSummary>>({})
  const pending = useRef<((ok: boolean) => void) | null>(null)
  // The event the popup is RSVPing to (null: a guide download's profile).
  const rsvpFor = useRef<{ eventId: string; name: string } | null>(null)
  // Remove confirmation (`n` remounts the dialog each time).
  const [removing, setRemoving] = useState<{
    eventId: string
    name: string
    n: number
    /** The email to remove; null: ask when several are going. */
    visitorId: string | null
    choices: DeviceEmail[]
    email: string | null
  } | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)
  const removeResolve = useRef<((ok: boolean) => void) | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const toastActionRef = useToastActionRef()

  // Load the server-side state once per page load.
  useEffect(() => {
    let cancelled = false
    fetch(`/api/visitor?locale=${locale}`, { cache: 'no-store', credentials: 'same-origin' })
      .then((r) => (r.ok ? (r.json() as Promise<ServerVisitorState>) : null))
      .then((s) => {
        if (s && !cancelled) visitorStore.sync(s)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [locale])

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
        const res = await saveProfile({ profile: s.me, locale, restore: true })
        if (res.ok) {
          visitorStore.setProfile(s.me)
          return true
        }
      }
      settle(false)
      rsvpFor.current = null
      setReason(why)
      setDialogKey((k) => k + 1)
      setDialogOpen(true)
      return new Promise<boolean>((resolve) => {
        pending.current = resolve
      })
    },
    [settle, locale],
  )

  const openRsvp = useCallback(
    (eventId: string, name: string): Promise<boolean> => {
      settle(false)
      rsvpFor.current = { eventId, name }
      setReason('going')
      setDialogKey((k) => k + 1)
      setDialogOpen(true)
      return new Promise<boolean>((resolve) => {
        pending.current = resolve
      })
    },
    [settle],
  )

  const onSubmit = useCallback(
    async (profile: Profile, website: string): Promise<DialogMessage | void> => {
      const target = rsvpFor.current
      if (target) {
        const res = await markGoingAction({
          eventId: target.eventId,
          profile,
          website,
          locale,
        }).catch(() => null)
        if (!res?.ok) return { text: res && !res.ok ? errorText(res.error) : FAILED, tone: 'error' }
        visitorStore.setProfile(profile)
        visitorStore.confirmGoing(res, target.eventId, res.summary.total)
        setSummaries((m) => ({ ...m, [target.eventId]: res.summary }))
        // Same email again: no duplicate; say so and let them use another email.
        if (res.already) return { text: t('alreadyGoing', { email: res.already }), tone: 'info' }
        setDialogOpen(false)
        settle(true)
        toast(t('added', { name: shortName({ name: target.name }) }))
        return
      }
      const res = await saveProfile({ profile, website, locale })
      if (!res.ok) return { text: errorText(res.error), tone: 'error' }
      visitorStore.setProfile(profile)
      setDialogOpen(false)
      settle(true)
    },
    [settle, toast, t, FAILED, locale, errorText],
  )

  const onOpenChange = useCallback(
    (open: boolean) => {
      setDialogOpen(open)
      if (!open) settle(false)
    },
    [settle],
  )

  const settleRemove = useCallback((ok: boolean) => {
    removeResolve.current?.(ok)
    removeResolve.current = null
  }, [])

  const requestRemove = useCallback(
    (eventId: string, name: string, visitorId?: string): Promise<boolean> => {
      settleRemove(false)
      returnFocus.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      const s = visitorStore.getSnapshot()
      const going = s.goingBy[eventId] ?? []
      const masked = (id: string) => s.emails.find((e) => e.id === id)?.masked ?? null
      // Several device emails going and none picked (event pages, cards): ask which.
      const choices =
        visitorId || going.length < 2
          ? []
          : going.map((id) => ({ id, masked: masked(id) ?? t('anotherEmail') }))
      const one = visitorId ?? (going.length === 1 ? going[0] : null)
      setRemoving((r) => ({
        eventId,
        name,
        n: (r?.n ?? 0) + 1,
        visitorId: one,
        choices,
        // Name the email only when the device uses more than one.
        email: one && s.emails.length > 1 ? masked(one) : null,
      }))
      setRemoveOpen(true)
      return new Promise<boolean>((resolve) => {
        removeResolve.current = resolve
      })
    },
    [settleRemove, t],
  )

  const undoRemove = useCallback(
    async (eventId: string, cancellationId: number) => {
      const res = await restoreGoingAction({ eventId, cancellationId, locale }).catch(() => null)
      if (!res?.ok) {
        if (res && !res.ok && res.needProfile) visitorStore.forgetVisitor()
        toast(res && !res.ok ? errorText(res.error) : FAILED)
        return
      }
      visitorStore.confirmGoing(res, eventId, res.summary.total)
      setSummaries((m) => ({ ...m, [eventId]: res.summary }))
      toast(t('addedBack'))
    },
    [toast, t, FAILED, locale, errorText],
  )

  const confirmRemove = useCallback(
    async (cancel: Cancel, chosen: string | null): Promise<string | null> => {
      if (!removing) return null
      const { eventId } = removing
      const visitorId = removing.visitorId ?? chosen
      const res = await removeGoingAction({ eventId, visitorId, ...cancel }).catch(() => null)
      if (!res?.ok) return res && !res.ok ? errorText(res.error) : FAILED
      visitorStore.confirmGoing(res, eventId, res.summary.total)
      setSummaries((m) => ({ ...m, [eventId]: res.summary }))
      setRemoveOpen(false)
      settleRemove(true)
      const cancellationId = res.cancellationId
      toast(
        t('removed'),
        cancellationId === null
          ? undefined
          : {
              duration: 6000,
              action: { label: t('undo'), onClick: () => void undoRemove(eventId, cancellationId) },
            },
      )
      return null
    },
    [removing, settleRemove, toast, undoRemove, t, FAILED, errorText],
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
      goingEmails: (id) => state.goingBy[id] ?? [],
      goingCount: (id) => Math.max(0, (state.counts[id] ?? 0) + delta(id)),
      summaryFor: (id) => summaries[id] ?? null,
      pendingDelta: delta,
      loadSummary,
      isSubscribed: (id) => state.subs.some((s) => s.eventId === id),
      requireProfile,
      openRsvp,
      requestRemove,
      forgetDevice: async () => {
        const res = await forgetDeviceAction().catch(() => null)
        if (!res?.ok) {
          toast(FAILED)
          return false
        }
        visitorStore.forgetDevice()
        toast(t('forgotten'))
        return true
      },
      subscribe: async (eventId, email, website, consent) => {
        const res = await subscribeToEvent({ eventId, email, website, locale, consent }).catch(
          () => null,
        )
        if (!res?.ok) return res ? errorText(res.error) : FAILED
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
  }, [
    state,
    ready,
    summaries,
    loadSummary,
    requireProfile,
    openRsvp,
    requestRemove,
    toast,
    t,
    FAILED,
    locale,
    errorText,
  ])

  return (
    <VisitorContext.Provider value={value}>
      {children}
      <ProfileDialog
        key={dialogKey}
        open={dialogOpen}
        reason={reason}
        initial={
          reason !== 'going' || !state.me
            ? null
            : // Canada: only the server's copy knows about Canada consent (CASL).
              needsExpressConsent(locale) && !state.known
              ? { ...state.me, emailOptIn: false }
              : state.me
        }
        onOpenChange={onOpenChange}
        onSubmit={onSubmit}
        segments={segments}
      />
      {removing ? (
        <RemoveGoingDialog
          key={removing.n}
          eventName={removing.name}
          emails={removing.choices}
          email={removing.email}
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
