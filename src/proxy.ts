/**
 * Locale routing for the public site (next-intl): /ca/... is the Canada site, every
 * other path is the US site, rewritten internally to /us/... . The admin, the APIs,
 * Next's own files and anything with a file extension are left alone.
 *
 * It also keeps the visitor's country (Vercel's IP lookup) in a small cookie for the
 * "Visiting from Canada?" bar, so the pages themselves stay static. Nobody is
 * redirected by country.
 */
import createMiddleware from 'next-intl/middleware'
import type { NextRequest } from 'next/server'

import { routing } from './i18n/routing'
import { GEO_COOKIE } from './lib/site-cookies'

const intl = createMiddleware(routing)

export default function proxy(req: NextRequest) {
  const res = intl(req)
  const country = req.headers.get('x-vercel-ip-country')?.toUpperCase()
  if (country && /^[A-Z]{2}$/.test(country) && req.cookies.get(GEO_COOKIE)?.value !== country) {
    res.cookies.set(GEO_COOKIE, country, { path: '/', sameSite: 'lax', maxAge: 60 * 60 * 24 })
  }
  return res
}

export const config = {
  matcher: ['/((?!api|admin|_next|_vercel|.*\\..*).*)'],
}
