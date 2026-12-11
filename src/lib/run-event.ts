/**
 * "Run an event" homepage block (Home settings → Run an event block): what to show on
 * one site, following the hide-empty rules. Client-safe, no Payload.
 *
 * - Off unless "Show block" is ticked for the site's country (it starts off).
 * - A card with no title and no text is left out; a card without a link (or without a
 *   button label) has no button. No cards: no block.
 * - Links to pages on this site get the site's prefix (/ca on the Canada site).
 */
import { hasContent } from './hasContent.ts'
import type { Country, Locale } from './locales.ts'
import { resolveHref, validateLinkUrl } from './nav.ts'

export interface RunEventCard {
  key: 'list' | 'partner'
  title: string
  /** Small pill next to the title ("Free"); null hides it. */
  badge: string | null
  text: string
  button: { label: string; href: string; external: boolean } | null
}

export interface RunEventBlock {
  /** '' hides the heading. */
  heading: string
  cards: RunEventCard[]
}

type RawCard = {
  title?: string | null
  badge?: string | null
  text?: string | null
  buttonLabel?: string | null
  url?: string | null
} | null

export type RawRunEvent = {
  show?: Partial<Record<Country, boolean | null>> | null
  heading?: string | null
  list?: RawCard
  partner?: RawCard
} | null

const clean = (v: string | null | undefined) => (hasContent(v) ? v!.trim() : '')

/** Payload validator for the link fields: empty (no button), or a valid link. */
export function validateOptionalLinkUrl(value: string | null | undefined): true | string {
  return hasContent(value) ? validateLinkUrl(value) : true
}

function card(key: RunEventCard['key'], raw: RawCard, locale: Locale): RunEventCard | null {
  const title = clean(raw?.title)
  const text = clean(raw?.text)
  if (!title && !text) return null
  const label = clean(raw?.buttonLabel)
  const url = clean(raw?.url)
  const button =
    label && url && validateLinkUrl(url) === true ? { label, ...resolveHref(url, locale) } : null
  return { key, title, badge: clean(raw?.badge) || null, text, button }
}

export function runEventBlock(
  raw: RawRunEvent | undefined,
  country: Country,
  locale: Locale,
): RunEventBlock | null {
  if (raw?.show?.[country] !== true) return null
  const cards = [
    card('list', raw.list ?? null, locale),
    card('partner', raw.partner ?? null, locale),
  ].filter((c): c is RunEventCard => c !== null)
  return cards.length ? { heading: clean(raw.heading), cards } : null
}
