'use client'

/**
 * A banner spot in the browser. The server renders the spot with an invisible copy of
 * the design's Lumber card (`.ad-sizer`, its text drawn by CSS) that sets the box to
 * exactly the design's size at every screen width, so nothing jumps. After hydration
 * the spot gets its random pick (./rotation.ts), laid over that box, and it fades in.
 * Nothing left for this spot: the box goes away.
 */
import { usePathname } from 'next/navigation'
import { useEffect, useId, useLayoutEffect, useRef, useSyncExternalStore } from 'react'

import type { FixedBanner, SpotShape } from '@/lib/types'
import { useCurrentLocale } from '@/lib/use-routes'
import { cn } from '@/lib/utils'

import { BannerView } from './BannerView'
import { getPick, registerSpot, subscribe } from './rotation'

export function BannerSpotClient({
  shape,
  desktop,
  phone,
  fixed,
}: {
  /** Show this banner instead of rotating (the homepage's custom banner, ./rotation.ts). */
  fixed?: FixedBanner
  shape: SpotShape
  /** Some live banner fits this spot on larger screens / on phones (else no box there). */
  desktop: boolean
  phone: boolean
}) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  // A new page (client-side navigation) gets new picks.
  const pathname = usePathname()
  const locale = useCurrentLocale()
  useEffect(() => {
    const el = ref.current
    return el ? registerSpot(id, el, shape, locale, fixed) : undefined
  }, [id, shape, fixed, pathname, locale])
  // Server and hydration render: undefined (the empty reserved box).
  const pick = useSyncExternalStore(
    subscribe,
    () => getPick(id),
    () => undefined,
  )

  // A text ad longer than the design's keeps the box size: its text is shortened.
  useLayoutEffect(() => {
    const card = ref.current?.querySelector<HTMLElement>('.ad-pick')
    if (!card || card.classList.contains('ad-img')) return
    fitText(card)
    const ro = new ResizeObserver(() => fitText(card))
    ro.observe(card)
    return () => ro.disconnect()
  }, [pick])

  const side = shape === 'narrow'
  return (
    <div
      ref={ref}
      className={cn(
        'ad-spot',
        side && 'side',
        !desktop && 'no-desktop',
        !phone && 'no-phone',
        pick === null && 'is-empty',
      )}
    >
      <div className={cn('ad', 'ad-sizer', side && 'side')} aria-hidden="true">
        <span className="lw" />
        <div>
          <b />
          <p />
        </div>
        <span className="btn" />
      </div>
      {pick ? (
        <BannerView banner={pick.banner} side={side} narrow={pick.shape === 'narrow'} />
      ) : null}
    </div>
  )
}

/**
 * The text or button sticks out of the card's padding box. (Not scrollHeight: the
 * card's decorative ring always reaches past its edge.)
 */
function overflows(card: HTMLElement): boolean {
  const r = card.getBoundingClientRect()
  const cs = getComputedStyle(card)
  const top = r.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop) - 1
  const bottom = r.bottom - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingBottom) + 1
  return [...card.children].some((c) => {
    if (getComputedStyle(c).position === 'absolute') return false
    const b = c.getBoundingClientRect()
    return b.top < top || b.bottom > bottom
  })
}

/** Clamps the body, then the headline, a line at a time until the card fits its box. */
function fitText(card: HTMLElement) {
  const parts = [card.querySelector('p'), card.querySelector('b')].filter(
    (el): el is HTMLElement => el !== null,
  )
  parts.forEach((el) => el.style.removeProperty('-webkit-line-clamp'))
  card.classList.remove('is-clamped')
  if (!overflows(card)) return
  card.classList.add('is-clamped')
  for (const el of parts) {
    const cs = getComputedStyle(el)
    const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4
    let lines = Math.max(1, Math.round(el.scrollHeight / line))
    el.style.setProperty('-webkit-line-clamp', String(lines))
    while (lines > 1 && overflows(card)) {
      lines--
      el.style.setProperty('-webkit-line-clamp', String(lines))
    }
    if (!overflows(card)) return
  }
}
