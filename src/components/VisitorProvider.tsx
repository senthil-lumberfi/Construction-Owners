'use client'

/**
 * Visitor context: localStorage state (Phase 1), the profile gate and toasts.
 * `requireProfile()` opens the "Tell us who you are" dialog when there is no
 * profile yet and resolves true once it is submitted, so the original action
 * ("I'm going", "Download event guide") continues (spec §4a, §7a).
 */
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'

import { visitorStore, type VisitorState } from '@/lib/local-store'
import type { Profile } from '@/lib/validators'

import { ProfileDialog, type ProfileReason, type SegmentOption } from './ProfileDialog'
import { ToastProvider, useToast } from './Toast'

interface VisitorContextValue extends VisitorState {
  /** False until localStorage has been read in the browser. */
  ready: boolean
  isGoing: (eventId: string) => boolean
  isSubscribed: (eventId: string) => boolean
  requireProfile: (reason?: ProfileReason) => Promise<boolean>
  markGoing: (eventId: string) => void
  unmarkGoing: (eventId: string) => void
  subscribe: (eventId: string, email: string) => void
  unsubscribe: (eventId: string) => void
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
  const [dialogOpen, setDialogOpen] = useState(false)
  const [reason, setReason] = useState<ProfileReason>('going')
  const pending = useRef<((ok: boolean) => void) | null>(null)

  const settle = useCallback((ok: boolean) => {
    pending.current?.(ok)
    pending.current = null
  }, [])

  const requireProfile = useCallback(
    (why: ProfileReason = 'going'): Promise<boolean> => {
      if (visitorStore.getSnapshot().me) return Promise.resolve(true)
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
    (profile: Profile) => {
      visitorStore.setProfile(profile)
      setDialogOpen(false)
      settle(true)
    },
    [settle],
  )

  const onOpenChange = useCallback(
    (open: boolean) => {
      setDialogOpen(open)
      if (!open) settle(false)
    },
    [settle],
  )

  const value = useMemo<VisitorContextValue>(
    () => ({
      ...state,
      ready,
      isGoing: (id) => state.going.includes(id),
      isSubscribed: (id) => state.subs.some((s) => s.eventId === id),
      requireProfile,
      markGoing: (id) => visitorStore.addGoing(id),
      unmarkGoing: (id) => visitorStore.removeGoing(id),
      subscribe: (eventId, email) => visitorStore.addSubscription({ eventId, email }),
      unsubscribe: (eventId) => visitorStore.removeSubscription(eventId),
      subscriptionFor: (eventId) => state.subs.find((s) => s.eventId === eventId)?.email ?? null,
      markGuideDownloaded: (eventId) => visitorStore.addGuide(eventId),
    }),
    [state, ready, requireProfile],
  )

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
