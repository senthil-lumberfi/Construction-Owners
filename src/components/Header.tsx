'use client'

import { useTranslations } from 'next-intl'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import { splitSitePath } from '@/lib/locale-paths'
import { usePublicPathname } from '@/lib/use-public-pathname'
import { useRoutes } from '@/lib/use-routes'
import { cn } from '@/lib/utils'

import { SiteSwitcher } from './SiteSwitcher'

type NavKey = 'home' | 'events' | 'calendar' | 'mine'

/** Only the four top-level pages light up their link; every other page (events, guides, …) lights none. */
function navKey(pathname: string): NavKey | null {
  const { path } = splitSitePath(pathname)
  if (path === '/') return 'home'
  if (path === '/events') return 'events'
  if (path === '/calendar') return 'calendar'
  if (path === '/my-events') return 'mine'
  return null
}

/** Sticky header (design `header.top`): Construction Owners logo + "Events 2027", main nav, US | CA. */
export function Header() {
  const t = useTranslations('header')
  const routes = useRoutes()
  const pathname = usePublicPathname()
  // The menu is open for the path it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const active = navKey(pathname)
  const nav: { key: NavKey; href: string; label: string }[] = [
    { key: 'home', href: routes.home(), label: t('explore') },
    { key: 'events', href: routes.events(), label: t('allEvents') },
    { key: 'calendar', href: routes.calendar(), label: t('calendar') },
    { key: 'mine', href: routes.myEvents(), label: t('myEvents') },
  ]

  return (
    <header className="top">
      <div className="wrap">
        <Link className="logo" href={routes.home()} aria-label={t('homeLabel')}>
          <Image
            src="/brand/logo-full.png"
            alt="Construction Owners"
            width={144}
            height={40}
            priority
            unoptimized
          />
          <span className="ev">{t('events2027')}</span>
        </Link>
        <div className="top-r">
          <nav className={cn('main', open && 'open')} id="nav" aria-label={t('mainNav')}>
            {nav.map((n) => (
              <Link
                key={n.key}
                href={n.href}
                className={cn(active === n.key && 'on')}
                aria-current={active === n.key ? 'page' : undefined}
              >
                {n.label}
              </Link>
            ))}
            <SiteSwitcher inMenu />
          </nav>
          <SiteSwitcher />
          <button
            className="menu-btn"
            type="button"
            aria-expanded={open}
            aria-controls="nav"
            onClick={() => setOpenOn(open ? null : pathname)}
          >
            {t('menu')}
          </button>
        </div>
      </div>
    </header>
  )
}
