/**
 * "Run an event" homepage block (Home settings → Run an event block): what to show on
 * one site, following the hide-empty rules. Client-safe, no Payload.
 *
 * - Off unless "Show block" is ticked for the site's country (it starts off).
 * - A card with no title and no text is left out. No cards: no block.
 * - Each card's button does one "Action":
 *   - Link: opens the link (pages on this site in the same tab, with the site's prefix,
 *     /ca on the Canada site; other sites in a new tab). With no link, the button opens
 *     the card's default HubSpot form in a popup instead (below).
 *   - HubSpot form: opens a HubSpot form in a popup (script loaded on click only): the
 *     card's own Portal ID and Form ID, or, while both are empty, the card's default
 *     form from Site settings → HubSpot forms ("Submit your event" for the list card,
 *     "Media partner" for the partner card), src/lib/hubspot.ts.
 *   A button needs its label and a link or a complete form; otherwise the card has no
 *   button.
 */
import { hasContent } from './hasContent.ts'
import {
  FORM_ID,
  PORTAL_ID,
  formRef,
  type HubSpotFormKey,
  type HubSpotFormRef,
  type HubSpotForms,
  type HubSpotRegion,
} from './hubspot.ts'
import type { Country, Locale } from './locales.ts'
import { resolveHref, validateLinkUrl } from './nav.ts'

export const RUN_EVENT_ACTIONS = [
  { value: 'link', label: 'Link' },
  { value: 'hubspot', label: 'HubSpot form (popup)' },
] as const
export type RunEventAction = (typeof RUN_EVENT_ACTIONS)[number]['value']

export { DEFAULT_HUBSPOT_REGION, HUBSPOT_REGIONS, hubSpotScriptUrl } from './hubspot.ts'
export type { HubSpotRegion } from './hubspot.ts'

export type RunEventButton =
  | { kind: 'link'; label: string; href: string; external: boolean }
  | { kind: 'hubspot'; label: string; portalId: string; formId: string; region: HubSpotRegion }

export interface RunEventCard {
  key: 'list' | 'partner'
  title: string
  /** Small pill next to the title ("Free"); null hides it. */
  badge: string | null
  text: string
  button: RunEventButton | null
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
  action?: string | null
  url?: string | null
  hubspotPortalId?: string | null
  hubspotFormId?: string | null
  hubspotRegion?: string | null
} | null

export type RawRunEvent = {
  show?: Partial<Record<Country, boolean | null>> | null
  heading?: string | null
  list?: RawCard
  partner?: RawCard
} | null

const clean = (v: string | null | undefined) => (hasContent(v) ? v!.trim() : '')

const actionOf = (sib: unknown): RunEventAction =>
  (sib as { action?: unknown } | undefined)?.action === 'hubspot' ? 'hubspot' : 'link'

type Opts = { siblingData?: unknown }

/** Payload validator for the link field: only with "Link"; empty means no button. */
export function validateOptionalLinkUrl(
  value: string | null | undefined,
  opts?: Opts,
): true | string {
  if (opts && actionOf(opts.siblingData) !== 'link') return true
  return hasContent(value) ? validateLinkUrl(value) : true
}

/**
 * Payload validators for the HubSpot fields (only with "HubSpot form"): both empty
 * means no button; one without the other, or a wrong format, is refused.
 */
export function validateHubSpotPortalId(value: string | null | undefined, opts?: Opts) {
  const sib = (opts?.siblingData ?? {}) as { hubspotFormId?: string | null }
  if (actionOf(opts?.siblingData) !== 'hubspot') return true
  if (!hasContent(value)) {
    return hasContent(sib.hubspotFormId)
      ? 'Add the Portal ID too (HubSpot: Settings → Account details, or the “portalId” in the form’s embed code), or clear the Form ID.'
      : true
  }
  return (
    PORTAL_ID.test(value!.trim()) ||
    'The Portal ID is a number, for example 1234567 (the “portalId” in the form’s embed code).'
  )
}

export function validateHubSpotFormId(value: string | null | undefined, opts?: Opts) {
  const sib = (opts?.siblingData ?? {}) as { hubspotPortalId?: string | null }
  if (actionOf(opts?.siblingData) !== 'hubspot') return true
  if (!hasContent(value)) {
    return hasContent(sib.hubspotPortalId)
      ? 'Add the Form ID too (the “formId” in the form’s embed code), or clear the Portal ID.'
      : true
  }
  return (
    FORM_ID.test(value!.trim()) ||
    'The Form ID looks like 1a2b3c4d-1234-5678-9abc-1234567890ab (the “formId” in the form’s embed code).'
  )
}

/** The Site settings form each card falls back to. */
export const RUN_EVENT_DEFAULT_FORMS: Record<RunEventCard['key'], HubSpotFormKey> = {
  list: 'submitEvent',
  partner: 'mediaPartner',
}

const NO_FORMS: HubSpotForms = { submitEvent: null, mediaPartner: null }

const popup = (label: string, form: HubSpotFormRef | null): RunEventButton | null =>
  form ? { kind: 'hubspot', label, ...form } : null

function button(
  key: RunEventCard['key'],
  raw: RawCard,
  locale: Locale,
  forms: HubSpotForms,
): RunEventButton | null {
  const label = clean(raw?.buttonLabel)
  if (!label) return null
  const fallback = forms[RUN_EVENT_DEFAULT_FORMS[key]]
  if (actionOf(raw) === 'hubspot') {
    const portalId = clean(raw?.hubspotPortalId)
    const formId = clean(raw?.hubspotFormId)
    // Both empty: the default form. Otherwise the card's own, if complete.
    if (!portalId && !formId) return popup(label, fallback)
    return popup(label, formRef(portalId, formId, raw?.hubspotRegion))
  }
  const url = clean(raw?.url)
  if (!url) return popup(label, fallback)
  if (validateLinkUrl(url) !== true) return null
  return { kind: 'link', label, ...resolveHref(url, locale) }
}

function card(
  key: RunEventCard['key'],
  raw: RawCard,
  locale: Locale,
  forms: HubSpotForms,
): RunEventCard | null {
  const title = clean(raw?.title)
  const text = clean(raw?.text)
  if (!title && !text) return null
  return {
    key,
    title,
    badge: clean(raw?.badge) || null,
    text,
    button: button(key, raw, locale, forms),
  }
}

/** `forms`: the site's default HubSpot forms (Site settings → HubSpot forms). */
export function runEventBlock(
  raw: RawRunEvent | undefined,
  country: Country,
  locale: Locale,
  forms: HubSpotForms = NO_FORMS,
): RunEventBlock | null {
  if (raw?.show?.[country] !== true) return null
  const cards = [
    card('list', raw.list ?? null, locale, forms),
    card('partner', raw.partner ?? null, locale, forms),
  ].filter((c): c is RunEventCard => c !== null)
  return cards.length ? { heading: clean(raw.heading), cards } : null
}
