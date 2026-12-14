/**
 * The HubSpot form pages: /submit-event and /media-partner (and /ca/…). Settings in
 * Site settings → Form pages, every field per country (Canada inherits the US value).
 * Client-safe, no Payload.
 *
 * The form is HubSpot's current embed (src/components/HubSpotEmbedForm): the portal's
 * script (src/lib/hubspot.ts `hubSpotEmbedScriptUrl`) turns a `div.hs-form-frame` into it.
 */
import { FORM_PAGES_COPY } from '../data/copy.ts'
import { hasContent } from './hasContent.ts'
import { DEFAULT_HUBSPOT_REGION, HUBSPOT_REGIONS, type HubSpotRegion } from './hubspot.ts'

export const FORM_PAGE_KEYS = ['submitEvent', 'mediaPartner'] as const
export type FormPageKey = (typeof FORM_PAGE_KEYS)[number]

/** The client's HubSpot account and forms (prefilled in Site settings). */
export const FORM_DEFAULTS = {
  hubspotPortalId: '24336868',
  hubspotRegion: DEFAULT_HUBSPOT_REGION,
  formIds: {
    submitEvent: '7b75fbd4-3e29-40b5-a89a-c5fc194d9c7b',
    mediaPartner: 'f2a9da48-af17-4ce5-b5d7-58f7c7ad209e',
  } satisfies Record<FormPageKey, string>,
}

/** US paths of the pages (/ca is added on the Canada site). */
export const FORM_PAGE_PATHS: Record<FormPageKey, string> = {
  submitEvent: '/submit-event',
  mediaPartner: '/media-partner',
}

export interface HubSpotFormRef {
  portalId: string
  formId: string
  region: HubSpotRegion
}

export interface FormPage {
  heading: string
  /** '' hides the intro. */
  intro: string
  /** null when the IDs are missing or invalid: the page shows the fallback message. */
  form: HubSpotFormRef | null
  /** Shown in the "form didn't load" message; null leaves the email out. */
  contactEmail: string | null
}

type RawPage = { formId?: string | null; heading?: string | null; intro?: string | null } | null

export type RawFormPages = {
  hubspotPortalId?: string | null
  hubspotRegion?: string | null
  contactEmail?: string | null
  submitEvent?: RawPage
  mediaPartner?: RawPage
} | null

const PORTAL_ID = /^\d{3,12}$/
const FORM_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL = /^[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[a-z]{2,}$/i

const clean = (v: string | null | undefined) => (hasContent(v) ? v!.trim() : '')

/** Payload validators (empty is allowed: the page then shows the fallback message). */
export const validatePortalId = (v: string | null | undefined): true | string =>
  !hasContent(v) ||
  PORTAL_ID.test(v!.trim()) ||
  'The Portal ID is a number, for example 24336868 (the “portalId” in the form’s embed code).'

export const validateFormId = (v: string | null | undefined): true | string =>
  !hasContent(v) ||
  FORM_ID.test(v!.trim()) ||
  'The Form ID looks like 1a2b3c4d-1234-5678-9abc-1234567890ab (the “formId” in the form’s embed code).'

export const validateEmail = (v: string | null | undefined): true | string =>
  !hasContent(v) || EMAIL.test(v!.trim()) || 'Enter an email address, like events@example.com.'

/**
 * One page's content on one site. Before the settings are saved (`raw` null) the
 * defaults apply; after that, a cleared heading falls back to the default wording
 * (a page needs a heading) and a cleared intro is hidden.
 */
export function formPage(raw: RawFormPages | undefined, key: FormPageKey): FormPage {
  const copy = FORM_PAGES_COPY[key]
  const page = raw ? (raw[key] ?? null) : null
  const portalId = raw ? clean(raw.hubspotPortalId) : FORM_DEFAULTS.hubspotPortalId
  const formId = raw ? clean(page?.formId) : FORM_DEFAULTS.formIds[key]
  const region =
    HUBSPOT_REGIONS.find((r) => r === raw?.hubspotRegion) ?? FORM_DEFAULTS.hubspotRegion
  const email = clean(raw?.contactEmail)
  return {
    heading: clean(page?.heading) || copy.heading,
    intro: raw ? clean(page?.intro) : copy.intro,
    form: PORTAL_ID.test(portalId) && FORM_ID.test(formId) ? { portalId, formId, region } : null,
    contactEmail: EMAIL.test(email) ? email : null,
  }
}

/** Both pages (Site settings → Form pages, already in the site's locale). */
export function formPages(raw: RawFormPages | undefined): Record<FormPageKey, FormPage> {
  return {
    submitEvent: formPage(raw, 'submitEvent'),
    mediaPartner: formPage(raw, 'mediaPartner'),
  }
}
