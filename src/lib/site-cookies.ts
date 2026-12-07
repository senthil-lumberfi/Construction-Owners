/**
 * Cookies for choosing a country site. Client-safe. None of them redirect anyone:
 * the URL alone decides which site a page belongs to.
 */

/** The site the visitor picked with the US | CA switcher ('us' or 'ca'). */
export const SITE_COOKIE = 'co_site'

/** The visitor's country from Vercel's IP lookup ('US', 'CA', …), set by the proxy. */
export const GEO_COOKIE = 'co_geo'

/** Set when the visitor closes the "Visiting from Canada?" bar. */
export const GEO_DISMISSED_COOKIE = 'co_geo_dismissed'

export const YEAR_SECONDS = 60 * 60 * 24 * 365

/** One cookie's value from `document.cookie` (client only). */
export function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  for (const part of document.cookie.split('; ')) {
    const eq = part.indexOf('=')
    if (eq > 0 && part.slice(0, eq) === name) return decodeURIComponent(part.slice(eq + 1))
  }
  return null
}
