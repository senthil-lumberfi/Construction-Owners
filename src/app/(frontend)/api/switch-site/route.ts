/**
 * The header's US | CA switcher and the "Visiting from Canada?" bar link here:
 * GET /api/switch-site?to=ca&from=/states/texas. Goes to the same page on the other
 * site when it has one (with that site's slug), else that site's home, and
 * remembers the choice in a cookie. Done on request so the pages stay static.
 */
import { NextResponse, type NextRequest } from 'next/server'

import { DEFAULT_LOCALE, isLocale, type Locale } from '@/lib/locales'
import { idsForSlug, pageFor, parseDocPath } from '@/lib/locale-pages'
import { localizePath, splitSitePath } from '@/lib/locale-paths'
import { routesFor } from '@/lib/routes'
import { SITE_COOKIE, YEAR_SECONDS } from '@/lib/site-cookies'

/** Pages every site has, by their US path (months are checked by the page itself). */
const SHARED = [/^\/$/, /^\/events$/, /^\/calendar$/, /^\/my-events$/, /^\/months\/[^/]+$/]

async function targetFor(to: Locale, from: string): Promise<string> {
  const home = routesFor(to).home()
  if (!from.startsWith('/') || from.startsWith('//')) return home
  const { path } = splitSitePath(from)
  const pathname = path.split(/[?#]/)[0]
  if (SHARED.some((re) => re.test(pathname))) {
    // Keep a search (?q=) on the events page; other pages drop their query.
    return localizePath(pathname === '/events' ? path.split('#')[0] : pathname, to)
  }
  const doc = parseDocPath(from)
  if (doc) {
    for (const id of await idsForSlug(doc.kind, doc.slug)) {
      const url = await pageFor(to, doc.kind, id)
      if (url) return url
    }
  }
  return home
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const raw = params.get('to')
  const to = isLocale(raw) ? raw : DEFAULT_LOCALE
  const target = await targetFor(to, params.get('from') ?? '/')
  const res = NextResponse.redirect(new URL(target, req.url), 303)
  res.cookies.set(SITE_COOKIE, to, { path: '/', sameSite: 'lax', maxAge: YEAR_SECONDS })
  res.headers.set('Cache-Control', 'private, no-store')
  res.headers.set('X-Robots-Tag', 'noindex')
  return res
}
