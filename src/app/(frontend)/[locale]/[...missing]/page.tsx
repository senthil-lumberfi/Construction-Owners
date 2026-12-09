import { redirectOrNotFound } from '@/lib/redirects'
import { prefixOf } from '@/lib/locales'
import { siteLocale } from '@/lib/site-locale'

/**
 * Any URL no other route matches: follow a matching redirect, else render the site
 * 404 (with header and footer). The catch-all is needed because the app has two
 * root layouts, (frontend) and (payload).
 */
export default async function MissingPage({ params }: PageProps<'/[locale]/[...missing]'>) {
  const locale = await siteLocale(params)
  const { missing } = await params
  return redirectOrNotFound(
    `${prefixOf(locale)}/${missing.map(encodeURIComponent).join('/')}`,
    locale,
  )
}
