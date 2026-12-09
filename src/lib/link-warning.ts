/**
 * Wording of the admin warning under a picker (or a quick link) whose item isn't on
 * the site of the locale being edited. Client-safe, used by
 * src/components/admin/LinkAvailability.
 */
import { DEFAULT_LOCALE, countryOf, prefixOf, type Locale } from './locales.ts'

const SITE: Record<Locale, { name: string; where: string; adjective: string; tick: string }> = {
  us: { name: 'the US site', where: 'the US site', adjective: 'US', tick: 'United States' },
  ca: { name: 'the Canada site', where: '/ca', adjective: 'Canadian', tick: 'Canada' },
}

const siteOf = (locale: string): Locale => countryOf(locale) as Locale

/**
 * "⚠ World of Concrete 2027 isn't on the Canada site, so this is hidden on /ca. Pick a
 * Canadian item or tick Canada on that event."
 *
 * - `hero`: the Home hero event, which on Canada falls back to the first featured
 *   Canada event instead of being hidden.
 * - `noPage`: the item is on that site but has no page there yet (for example a city
 *   with no published events on that site), so a link to it is left out.
 */
export function linkWarning({
  title,
  noun,
  locale,
  hero = false,
  noPage = false,
  missing = false,
}: {
  title: string
  noun: string
  locale: string
  hero?: boolean
  noPage?: boolean
  /** A typed path that matches no item at all. */
  missing?: boolean
}): string {
  const site = SITE[siteOf(locale)]
  const fix = `Pick a ${site.adjective} item or tick ${site.tick} on that ${noun}.`
  if (missing) {
    return `⚠ Nothing uses the address ${title}, so this link is hidden on ${site.where}.`
  }
  if (noPage) {
    return `⚠ ${title} has no page on ${site.name} yet (nothing published there), so this link is hidden on ${site.where}.`
  }
  if (hero && siteOf(locale) !== DEFAULT_LOCALE) {
    return `⚠ ${title} isn't on ${site.name}, so ${prefixOf(siteOf(locale))} shows the first featured ${site.adjective} event in the hero instead (no hero if there's none). Pick a ${site.adjective} event or tick ${site.tick} on that event.`
  }
  return `⚠ ${title} isn't on ${site.name}, so this is hidden on ${site.where}. ${fix}`
}

/** "Event" → "event", "State or province" → "state or province". */
export const nounOf = (singular: unknown, fallback: string): string => {
  const s = typeof singular === 'string' ? singular : fallback
  return s.charAt(0).toLowerCase() + s.slice(1)
}
