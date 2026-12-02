'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import { cn } from '@/lib/utils'

const NAV = [
  { href: '/', label: 'Explore', key: 'home' },
  { href: '/events', label: 'All events', key: 'events' },
  { href: '/calendar', label: 'Calendar', key: 'calendar' },
  { href: '/my-events', label: 'My events', key: 'my-events' },
] as const

/** Reference `navKey`: only the four top-level pages light up; everything else is "Explore". */
function navKey(pathname: string): (typeof NAV)[number]['key'] {
  if (pathname === '/events') return 'events'
  if (pathname === '/calendar') return 'calendar'
  if (pathname === '/my-events') return 'my-events'
  return 'home'
}

/** Sticky blurred header (reference `header.top`). */
export function Header() {
  const pathname = usePathname()
  // The menu is open for the path it was opened on, so navigating closes it
  // (the reference closes it on every render).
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
          />
          <span className="ev">Events 2027</span>
        </Link>
        <button
          type="button"
          className="menu-btn"
          aria-label="Menu"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpenOn(open ? null : pathname)}
        >
          Menu
        </button>
        <nav id="main-nav" className={cn('main', open && 'open')} aria-label="Main">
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
