/**
 * POST /api/events/:id/duplicate-canada (staff only): "Duplicate as Canada event".
 * Copies the event's last saved US version into a new Canada-only draft (rules in
 * src/lib/canada-copy.ts) and returns its id, so the admin can open it.
 */
import type { Endpoint } from 'payload'

import { isAvailableIn } from '@/lib/availability'
import { canadaCopyData } from '@/lib/canada-copy'
import { DEFAULT_LOCALE } from '@/lib/locales'

import { isStaff } from './shared'

const fail = (message: string, status: number) => Response.json({ message }, { status })

export const duplicateAsCanada: Endpoint = {
  path: '/:id/duplicate-canada',
  method: 'post',
  handler: async (req) => {
    const user = req.user as { role?: string } | null
    if (!isStaff(user)) return fail('You need to be signed in as staff.', 403)
    const id = String(req.routeParams?.id ?? '')
    if (!/^\d+$/.test(id)) return fail('Unknown event.', 404)

    const source = await req.payload
      .findByID({
        collection: 'events',
        id,
        locale: DEFAULT_LOCALE,
        fallbackLocale: false,
        // The last saved version, published or not: what the editor sees.
        draft: true,
        depth: 0,
        overrideAccess: false,
        user: req.user,
      })
      .catch(() => null)
    if (!source) return fail('Unknown event.', 404)
    if (!isAvailableIn(source.availableIn, 'us') || !source.name || !source.slug) {
      return fail('This event has no US version to copy.', 400)
    }

    try {
      const copy = await req.payload.create({
        collection: 'events',
        locale: 'ca',
        draft: true,
        data: canadaCopyData(source as unknown as Record<string, unknown>) as never,
        overrideAccess: false,
        user: req.user,
      })
      return Response.json({ id: copy.id, slug: copy.slug })
    } catch (err) {
      req.payload.logger.error({ err }, 'Duplicate as Canada event failed')
      return fail('The Canada copy could not be created. Please try again.', 500)
    }
  },
}
