'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import { LogoMark } from '@/components/icons'
import { useVisitor } from '@/components/VisitorProvider'
import { cn } from '@/lib/utils'

type NavKey = 'home' | 'events' | 'calendar' | 'mine' | 'insights'

/** Live site `navKey`: only top-level pages light up; everything else is "Explore". */
function navKey(pathname: string): NavKey {
  if (pathname === '/events') return 'events'
  if (pathname === '/calendar') return 'calendar'
  if (pathname === '/my-events') return 'mine'
  return 'home'
}

/**
 * Sticky header (live site `header.top`): logo + "Construction Owners / Events 2027",
 * nav with a My events count pill and an Insights link for the client team.
 */
export function Header() {
  const pathname = usePathname()
  // Insights shows for people signed in to the admin (from /api/visitor).
  const { going, staff: showInsights } = useVisitor()
  // The menu is open for the path it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const active = navKey(pathname)
  const current = (k: NavKey) => (active === k ? ('page' as const) : undefined)

  return (
    <header className="top">
      <div className="wrap">
        <Link className="brand" href="/" aria-label="Construction Owners Events, home">
          <span className="logo">
            <LogoMark />
          </span>
          <span>
            <b>Construction Owners</b>
            <small>Events 2027</small>
          </span>
        </Link>
        <button
          className="menu-btn"
          type="button"
          aria-expanded={open}
          aria-controls="nav"
          onClick={() => setOpenOn(open ? null : pathname)}
        >
          Menu
        </button>
        <nav className={cn('nav', open && 'open')} id="nav" aria-label="Main">
          <Link href="/" aria-current={current('home')}>
            Explore
          </Link>
          <Link href="/events" aria-current={current('events')}>
            All events
          </Link>
          <Link href="/calendar" aria-current={current('calendar')}>
            Calendar
          </Link>
          <Link href="/my-events" aria-current={current('mine')}>
            My events
            <span className="pill" hidden={!going.length}>
              {going.length}
            </span>
          </Link>
          {/* Shown to signed-in admins/editors only (Phase 2+); visitors never see it.
              Plain <a>: /admin is Payload's own app and needs a full page load. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/admin/insights" hidden={!showInsights}>
            Insights
          </a>
        </nav>
      </div>
    </header>
  )
}
