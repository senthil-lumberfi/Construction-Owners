/** HubSpot forms: data regions and script addresses. Client-safe. */

/** HubSpot data regions (the "region" in a form's embed code). */
export const HUBSPOT_REGIONS = ['na1', 'na2', 'na3', 'eu1', 'ap1'] as const
export type HubSpotRegion = (typeof HUBSPOT_REGIONS)[number]
export const DEFAULT_HUBSPOT_REGION: HubSpotRegion = 'na1'

/** The forms v2 script (`hbspt.forms.create`, the "Run an event" popup). */
export function hubSpotScriptUrl(region: HubSpotRegion): string {
  return region === 'eu1'
    ? 'https://js-eu1.hsforms.net/forms/embed/v2.js'
    : 'https://js.hsforms.net/forms/embed/v2.js'
}

/**
 * The current embed script for a portal: it turns each `div.hs-form-frame` (with
 * data-region, data-portal-id and data-form-id) into the form (the form pages).
 */
export function hubSpotEmbedScriptUrl(portalId: string, region: HubSpotRegion): string {
  const host = region === 'eu1' ? 'js-eu1.hsforms.net' : 'js.hsforms.net'
  return `https://${host}/forms/embed/${encodeURIComponent(portalId)}.js`
}
