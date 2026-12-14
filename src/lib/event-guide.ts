/**
 * An event's guide (Events → Event guide): an uploaded PDF or a link to a guide hosted
 * elsewhere, behind the event page's guide button. Client-safe, no Payload.
 *
 * - The file wins when both are filled.
 * - Neither (or only an invalid link): no guide, and the button is hidden.
 * - The button label defaults to "View event guide".
 * - Every field is per country: Canada inherits the US value until it's changed.
 */
import { hasContent } from './hasContent.ts'

export const DEFAULT_GUIDE_LABEL = 'View event guide'

export interface EventGuide {
  /** The PDF's address (a media file) or the external link. */
  url: string
  label: string
}

export type RawEventGuide = {
  /** The uploaded file's URL, already resolved from the media collection. */
  fileUrl?: string | null
  url?: string | null
  buttonLabel?: string | null
} | null

const WEB_LINK = /^https?:\/\/[^\s/]+\.[^\s]+$/i

/** Payload validator for the link: empty, or a full web address. */
export const validateGuideUrl = (v: string | null | undefined): true | string =>
  !hasContent(v) ||
  WEB_LINK.test(v!.trim()) ||
  'Use a full web address starting with https://, for example https://example.com/guide.pdf.'

export function eventGuide(raw: RawEventGuide | undefined): EventGuide | null {
  const file = raw?.fileUrl?.trim()
  const link = raw?.url?.trim()
  const url = file || (link && WEB_LINK.test(link) ? link : '')
  if (!url) return null
  return {
    url,
    label: (hasContent(raw?.buttonLabel) && raw!.buttonLabel!.trim()) || DEFAULT_GUIDE_LABEL,
  }
}
