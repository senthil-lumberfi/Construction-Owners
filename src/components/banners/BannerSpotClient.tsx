'use client'

/**
 * A banner spot in the browser. The server renders the empty box with its height
 * reserved (fixed aspect ratio), so nothing jumps; after hydration the spot gets its
 * random pick (./rotation.ts) and the banner fades in. Nothing left for this spot:
 * the box goes away.
 */
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useSyncExternalStore } from 'react'

import type { SpotShape } from '@/lib/types'
import { cn } from '@/lib/utils'

import { BannerView } from './BannerView'
import { getPick, registerSpot, subscribe } from './rotation'

export function BannerSpotClient({
  shape,
  desktop,
  phone,
}: {
  shape: SpotShape
  /** Some live banner fits this spot on larger screens / on phones (else no box there). */
  desktop: boolean
  phone: boolean
}) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  // A new page (client-side navigation) gets new picks.
  const pathname = usePathname()
  useEffect(() => {
    const el = ref.current
    return el ? registerSpot(id, el, shape) : undefined
  }, [id, shape, pathname])
  // Server and hydration render: undefined (the empty reserved box).
  const pick = useSyncExternalStore(
    subscribe,
    () => getPick(id),
    () => undefined,
  )

  return (
    <div
      ref={ref}
      className={cn(
        'ad-spot',
        shape === 'narrow' && 'side',
        !desktop && 'no-desktop',
        !phone && 'no-phone',
        pick === null && 'is-empty',
      )}
    >
      {pick ? (
        <BannerView
          banner={pick.banner}
          side={shape === 'narrow'}
          narrow={pick.shape === 'narrow'}
        />
      ) : null}
    </div>
  )
}
