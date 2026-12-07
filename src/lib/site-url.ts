/**
 * The site's own addresses (no trailing slash). No imports: payload.config uses it.
 *
 * Production is NEXT_PUBLIC_SITE_URL. A Vercel preview deployment answers on its
 * branch URL (and its deployment URL), so there the site, canonicals, emails and the
 * admin use the preview's own address, and both preview addresses are trusted for
 * signed-in admin requests. Uses Vercel's system env vars (VERCEL_ENV,
 * VERCEL_BRANCH_URL, VERCEL_URL), which exist on the server only.
 */
const clean = (url: string) => url.replace(/\/+$/, '')
const https = (host: string | undefined) => (host ? `https://${clean(host)}` : null)

const isPreview = () => process.env.VERCEL_ENV === 'preview'

/** NEXT_PUBLIC_SITE_URL, or on a preview its branch (else deployment) URL; null if unset. */
export function deploymentUrl(): string | null {
  if (isPreview()) {
    const own = https(process.env.VERCEL_BRANCH_URL) ?? https(process.env.VERCEL_URL)
    if (own) return own
  }
  const env = process.env.NEXT_PUBLIC_SITE_URL
  return env ? clean(env) : null
}

/**
 * Origins whose signed-in requests Payload accepts (csrf) and that may call the API
 * from a browser (cors). Production: NEXT_PUBLIC_SITE_URL only. Previews add their
 * branch and deployment URLs. Exact origins, no wildcards.
 */
export function trustedOrigins(): string[] {
  const env = process.env.NEXT_PUBLIC_SITE_URL
  const list = [env ? clean(env) : null]
  if (isPreview()) list.push(https(process.env.VERCEL_BRANCH_URL), https(process.env.VERCEL_URL))
  return [...new Set(list.filter((o): o is string => Boolean(o)))]
}

/**
 * Public site origin: this deployment's address (see deploymentUrl), else Vercel's
 * production domain or deployment URL, else the request's origin.
 */
export function siteUrl(req?: Request): string {
  const own = deploymentUrl()
  if (own) return own
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
  if (vercel) return `https://${vercel}`
  if (req) return new URL(req.url).origin
  return 'http://localhost:3000'
}
