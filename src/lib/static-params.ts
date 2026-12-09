/**
 * Build-time params for the [locale]/…/[slug] pages.
 *
 * Next prerenders a nested dynamic route only when every parent value (each
 * locale) yields at least one slug: if one site has none yet (e.g. no guides on
 * the Canada site), the route's pages aren't prerendered on any site. A site
 * without items gets one placeholder slug instead, whose page is a 404 (the
 * pattern in Next's generateStaticParams docs). Client-safe, no imports.
 */
export const PLACEHOLDER_SLUG = '__placeholder__'

export function slugParams(slugs: string[]): { slug: string }[] {
  return (slugs.length ? slugs : [PLACEHOLDER_SLUG]).map((slug) => ({ slug }))
}
