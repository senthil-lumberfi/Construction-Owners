import 'server-only'

/**
 * Missing pages: follow a matching entry in the `redirects` collection (301/302,
 * added automatically when a slug changes) or show the 404 (spec §7f, §8).
 */
import { notFound, permanentRedirect, redirect } from 'next/navigation'

import { getPayloadClient } from './cms'
import { routes } from './routes'

const PATHS: Record<string, (slug: string) => string> = {
  events: routes.event,
  segments: routes.segment,
  regions: routes.region,
  cities: routes.city,
  guides: routes.guide,
}

type RedirectTo = {
  type?: 'reference' | 'custom' | null
  url?: string | null
  reference?: { relationTo: string; value: number | { slug?: string | null } } | null
}

async function targetOf(to: RedirectTo | undefined): Promise<string | null> {
  if (!to) return null
  if (to.type === 'custom') return to.url || null
  const ref = to.reference
  if (!ref || !PATHS[ref.relationTo]) return null
  let slug = typeof ref.value === 'object' ? ref.value.slug : null
  if (!slug && typeof ref.value === 'number') {
    const payload = await getPayloadClient()
    const doc = await payload
      .findByID({ collection: ref.relationTo as 'events', id: ref.value, depth: 0 })
      .catch(() => null)
    slug = doc?.slug ?? null
  }
  return slug ? PATHS[ref.relationTo](slug) : null
}

export async function redirectOrNotFound(path: string): Promise<never> {
  const clean = '/' + path.replace(/^\/+|\/+$/g, '')
  const payload = await getPayloadClient()
  const found = await payload.find({
    collection: 'redirects',
    where: { from: { in: [clean, `${clean}/`] } },
    limit: 1,
    depth: 1,
  })
  const doc = found.docs[0] as { to?: RedirectTo; type?: string } | undefined
  const target = await targetOf(doc?.to)
  if (target && target !== clean) {
    if (doc?.type === '302') redirect(target)
    permanentRedirect(target)
  }
  notFound()
}
