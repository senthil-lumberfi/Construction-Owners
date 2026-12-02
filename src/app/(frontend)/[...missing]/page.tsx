import { redirectOrNotFound } from '@/lib/redirects'

/**
 * Any URL no other route matches: follow a matching redirect, else render the site
 * 404 (with header and footer). The catch-all is needed because the app has two
 * root layouts, (frontend) and (payload).
 */
export default async function MissingPage({ params }: PageProps<'/[...missing]'>) {
  const { missing } = await params
  return redirectOrNotFound('/' + missing.map(encodeURIComponent).join('/'))
}
