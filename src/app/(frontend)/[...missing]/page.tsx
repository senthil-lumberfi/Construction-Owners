import { notFound } from 'next/navigation'

/**
 * Any URL no other route matches renders the site 404 (with header and footer).
 * Needed because the app has two root layouts, (frontend) and (payload).
 * Phase 2: check the `redirects` collection here before calling notFound().
 */
export default function MissingPage() {
  notFound()
}
