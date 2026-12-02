/** Public site origin (no trailing slash): NEXT_PUBLIC_SITE_URL, else the request's origin. */
export function siteUrl(req?: Request): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '')
  if (env) return env
  if (req) return new URL(req.url).origin
  return 'http://localhost:3000'
}
