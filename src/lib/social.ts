/**
 * Company contact details from Site settings, shared by the site footer and every
 * email footer: the postal address (anti-spam law asks for one in each email) and
 * optional social links, each hidden when empty. Client-safe.
 */
import { hasContent, text } from './hasContent.ts'

export const SOCIAL_NETWORKS = [
  { key: 'linkedin', label: 'LinkedIn', example: 'https://www.linkedin.com/company/…' },
  { key: 'x', label: 'X', example: 'https://x.com/…' },
  { key: 'facebook', label: 'Facebook', example: 'https://www.facebook.com/…' },
  { key: 'instagram', label: 'Instagram', example: 'https://www.instagram.com/…' },
  { key: 'youtube', label: 'YouTube', example: 'https://www.youtube.com/@…' },
] as const

export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number]['key']
export type SocialUrls = Record<SocialNetwork, string | null>

export const EMPTY_SOCIAL: SocialUrls = {
  linkedin: null,
  x: null,
  facebook: null,
  instagram: null,
  youtube: null,
}

export interface SocialLink {
  network: SocialNetwork
  label: string
  url: string
}

/** Stored values (a Payload group) as trimmed URLs, empty ones as null. */
export function socialUrls(
  raw: Partial<Record<SocialNetwork, string | null>> | null | undefined,
): SocialUrls {
  return Object.fromEntries(SOCIAL_NETWORKS.map(({ key }) => [key, text(raw?.[key])])) as SocialUrls
}

/** Links that are set, in the order above. */
export function socialLinks(
  urls: Partial<Record<SocialNetwork, string | null>> | null | undefined,
): SocialLink[] {
  return SOCIAL_NETWORKS.flatMap(({ key, label }) => {
    const url = text(urls?.[key])
    return url ? [{ network: key, label, url }] : []
  })
}

/** The address as lines (one per line the editor typed), without blank lines. */
export function addressLines(address: string | null | undefined): string[] {
  return (address ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(hasContent)
}

/** Payload validator for the social link fields: empty, or a full https:// link. */
export function validateSocialUrl(value: string | null | undefined): true | string {
  if (!hasContent(value)) return true
  try {
    const u = new URL(value!.trim())
    return u.protocol === 'https:' ? true : 'Use a full link starting with https://'
  } catch {
    return 'Use a full link starting with https://'
  }
}
