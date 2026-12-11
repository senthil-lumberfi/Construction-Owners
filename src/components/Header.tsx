'use client'

import { useTranslations } from 'next-intl'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import { splitSitePath } from '@/lib/locale-paths'
import type { NavLink } from '@/lib/nav'
import { usePublicPathname } from '@/lib/use-public-pathname'
import { useRoutes } from '@/lib/use-routes'
import { cn } from '@/lib/utils'

import { SiteSwitcher } from './SiteSwitcher'

/** A link lights up on its own page only (not on the pages under it), ignoring the query. */
function isCurrent(link: NavLink, pathname: string): boolean {
  if (link.external) return false
  return splitSitePath(link.href.split(/[?#]/)[0]).path === splitSitePath(pathname).path
}

/**
 * Sticky header (design `header.top`): Construction Owners logo + "Events 2027", the
 * main nav (links from "Navigation & footer"; also the mobile menu), US | CA.
 */
export function Header({ links }: { links: NavLink[] }) {
  const t = useTranslations('header')
  const routes = useRoutes()
  const pathname = usePublicPathname()
  // The menu is open for the path it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname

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
            {links.map((n, i) => {
              const on = isCurrent(n, pathname)
              const props = {
                className: cn(on && 'on'),
                'aria-current': on ? ('page' as const) : undefined,
                ...(n.newTab ? { target: '_blank', rel: 'noopener' } : {}),
              }
              return n.external ? (
                <a key={i} href={n.href} {...props}>
                  {n.label}
                </a>
              ) : (
                <Link key={i} href={n.href} {...props}>
                  {n.label}
                </Link>
              )
            })}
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
