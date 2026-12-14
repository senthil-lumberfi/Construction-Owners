/**
 * HubSpot forms: data regions, the forms script, and the site's default forms
 * (Site settings → HubSpot forms). Client-safe, no Payload.
 *
 * The homepage "Run an event" popup (src/lib/run-event.ts) uses these defaults when a
 * card has no link and no IDs of its own: the "Submit your event" form for the list
 * card, the "Media partner" form for the partner card.
 */
import { hasContent } from './hasContent.ts'

/** HubSpot data regions (the "region" in a form's embed code). */
export const HUBSPOT_REGIONS = ['na1', 'na2', 'na3', 'eu1', 'ap1'] as const
export type HubSpotRegion = (typeof HUBSPOT_REGIONS)[number]
export const DEFAULT_HUBSPOT_REGION: HubSpotRegion = 'na1'

/**
 * HubSpot's embed script for a portal (the "Run an event" popup): it turns each
 * `div.hs-form-frame` (data-region, data-portal-id, data-form-id) into the form, and
 * fires `hs-form-event:on-ready` (detail: formId, instanceId) when a form is ready.
 */
export function hubSpotScriptUrl(portalId: string, region: HubSpotRegion): string {
  const host = region === 'eu1' ? 'js-eu1.hsforms.net' : 'js.hsforms.net'
  return `https://${host}/forms/embed/${encodeURIComponent(portalId)}.js`
}

/** The window event the embed fires when a form is ready. */
export const HUBSPOT_READY_EVENT = 'hs-form-event:on-ready'

/** Which form a "Run an event" card opens by default. */
export type HubSpotFormKey = 'submitEvent' | 'mediaPartner'

/** The client's HubSpot account and forms (prefilled in Site settings → HubSpot forms). */
export const HUBSPOT_FORM_DEFAULTS = {
  portalId: '24336868',
  region: DEFAULT_HUBSPOT_REGION,
  formIds: {
    submitEvent: '7b75fbd4-3e29-40b5-a89a-c5fc194d9c7b',
    mediaPartner: 'f2a9da48-af17-4ce5-b5d7-58f7c7ad209e',
  } satisfies Record<HubSpotFormKey, string>,
}

export const PORTAL_ID = /^\d{3,12}$/
export const FORM_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface HubSpotFormRef {
  portalId: string
  formId: string
  region: HubSpotRegion
}

/** Site settings → HubSpot forms, as stored (already in the site's locale). */
export type RawHubSpotForms = {
  portalId?: string | null
  region?: string | null
  submitEventFormId?: string | null
  mediaPartnerFormId?: string | null
} | null

/** The site's default forms; null for a form whose IDs are missing or invalid. */
export type HubSpotForms = Record<HubSpotFormKey, HubSpotFormRef | null>

const clean = (v: string | null | undefined) => (hasContent(v) ? v!.trim() : '')

export const regionOf = (v: unknown): HubSpotRegion =>
  HUBSPOT_REGIONS.find((r) => r === v) ?? DEFAULT_HUBSPOT_REGION

/** A form from its IDs, or null unless both are valid. */
export function formRef(portalId: string, formId: string, region: unknown): HubSpotFormRef | null {
  return PORTAL_ID.test(portalId) && FORM_ID.test(formId)
    ? { portalId, formId, region: regionOf(region) }
    : null
}

/** The default forms; before Site settings are saved (`raw` null), the client's forms. */
export function hubSpotForms(raw: RawHubSpotForms | undefined): HubSpotForms {
  if (!raw) {
    const d = HUBSPOT_FORM_DEFAULTS
    return {
      submitEvent: formRef(d.portalId, d.formIds.submitEvent, d.region),
      mediaPartner: formRef(d.portalId, d.formIds.mediaPartner, d.region),
    }
  }
  const portalId = clean(raw.portalId)
  return {
    submitEvent: formRef(portalId, clean(raw.submitEventFormId), raw.region),
    mediaPartner: formRef(portalId, clean(raw.mediaPartnerFormId), raw.region),
  }
}

/** Payload validators (empty is allowed: the buttons that need the form are hidden). */
export const validatePortalId = (v: string | null | undefined): true | string =>
  !hasContent(v) ||
  PORTAL_ID.test(v!.trim()) ||
  'The Portal ID is a number, for example 24336868 (the “portalId” in the form’s embed code).'

export const validateFormId = (v: string | null | undefined): true | string =>
  !hasContent(v) ||
  FORM_ID.test(v!.trim()) ||
  'The Form ID looks like 1a2b3c4d-1234-5678-9abc-1234567890ab (the “formId” in the form’s embed code).'
