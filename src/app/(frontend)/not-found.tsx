import type { Metadata } from 'next'

import { Chip } from '@/components/Chip'
import { routes } from '@/lib/routes'

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false },
}

/**
 * 404 for the public site (unknown URLs, unpublished events, states and cities with
 * no events). The design has no 404, so this uses its page header and chips.
 */
export default function NotFound() {
  return (
    <div className="wrap">
      <div className="page-h">
        <h1 className="display">We couldn’t find that page</h1>
        <p>
          The event or page may have moved, or the link may be mistyped. Try one of these instead.
        </p>
      </div>
      <div className="ev-tags" style={{ marginTop: 8 }}>
        <Chip href={routes.home()}>Explore events</Chip>
        <Chip href={routes.events()}>All 2027 events</Chip>
        <Chip href={routes.calendar()}>2027 calendar</Chip>
        <Chip href={routes.guide('must-attend-2027')}>Top 10 must-attend events</Chip>
      </div>
    </div>
  )
}
