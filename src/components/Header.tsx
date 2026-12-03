'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import { cn } from '@/lib/utils'

type NavKey = 'home' | 'events' | 'calendar' | 'mine'

/** Only the four top-level pages light up their link; every other page (events, guides, …) lights none. */
function navKey(pathname: string): NavKey | null {
  if (pathname === '/') return 'home'
  if (pathname === '/events') return 'events'
  if (pathname === '/calendar') return 'calendar'
  if (pathname === '/my-events') return 'mine'
  return null
}

const NAV: { key: NavKey; href: string; label: string }[] = [
  { key: 'home', href: '/', label: 'Explore' },
  { key: 'events', href: '/events', label: 'All events' },
  { key: 'calendar', href: '/calendar', label: 'Calendar' },
  { key: 'mine', href: '/my-events', label: 'My events' },
]

/** Sticky header (design `header.top`): Construction Owners logo + "Events 2027", main nav. */
export function Header() {
  const pathname = usePathname()
  // The menu is open for the path it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const active = navKey(pathname)

  return (
    <header className="top">
      <div className="wrap">
        <Link className="logo" href="/" aria-label="Construction Owners Events 2027, home">
          <Image
            src="/brand/logo-full.png"
            alt="Construction Owners"
            width={144}
            height={40}
            priority
            unoptimized
          />
          <span className="ev">Events 2027</span>
        </Link>
        <button
          className="menu-btn"
          type="button"
          aria-label="Menu"
          aria-expanded={open}
          aria-controls="nav"
          onClick={() => setOpenOn(open ? null : pathname)}
        >
          Menu
        </button>
        <nav className={cn('main', open && 'open')} id="nav" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.key}
              href={n.href}
              className={cn(active === n.key && 'on')}
              aria-current={active === n.key ? 'page' : undefined}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
