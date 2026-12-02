/**
 * Public site origin (no trailing slash): NEXT_PUBLIC_SITE_URL, else Vercel's
 * production domain or deployment URL (system env vars), else the request's origin.
 */
export function siteUrl(req?: Request): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '')
  if (env) return env
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
  if (vercel) return `https://${vercel}`
  if (req) return new URL(req.url).origin
  return 'http://localhost:3000'
}
