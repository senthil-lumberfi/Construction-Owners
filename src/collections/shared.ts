/**
 * Shared access rules, fields and hooks for the Payload collections.
 * Roles: admin (everything, incl. visitor data) and editor (content only).
 */
import type {
  Access,
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  Field,
  FieldHook,
} from 'payload'

import { slugify } from '@/lib/format'

type RoleUser = { role?: string | null } | null | undefined

export const isAdmin = (user: RoleUser) => user?.role === 'admin'
export const isStaff = (user: RoleUser) => user?.role === 'admin' || user?.role === 'editor'

export const adminOnly: Access = ({ req }) => isAdmin(req.user as RoleUser)
export const staffOnly: Access = ({ req }) => isStaff(req.user as RoleUser)
export const anyone: Access = () => true

/** Drafts: the public sees published documents only. */
export const publishedOrStaff: Access = ({ req }) =>
  isStaff(req.user as RoleUser) ? true : { _status: { equals: 'published' } }

/** Fills an empty slug from another field (e.g. name) and normalizes it. */
const formatSlug =
  (from: string): FieldHook =>
  ({ value, data, originalDoc }) => {
    if (typeof value === 'string' && value.trim()) return slugify(value)
    const source = data?.[from] ?? originalDoc?.[from]
    return typeof source === 'string' ? slugify(source) : value
  }

export function slugField(from = 'name'): Field {
  return {
    name: 'slug',
    type: 'text',
    required: true,
    unique: true,
    index: true,
    admin: {
      position: 'sidebar',
      description: `Used in the page URL. Leave empty to generate it from the ${from}. Changing it adds a 301 redirect from the old URL.`,
    },
    hooks: { beforeValidate: [formatSlug(from)] },
  }
}

/** Groups in the admin sidebar. */
export const GROUP = {
  content: 'Content',
  homepage: 'Homepage',
  leads: 'Leads',
  settings: 'Site settings',
} as const

/**
 * Revalidate the public site after content changes (spec §7f). Content is shared
 * widely (footer, counts, guides that filter on fields), so a content change
 * revalidates every page under the frontend layout. No-op outside Next (seed, CLI).
 */
export async function revalidateSite() {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
  } catch {
    // Not running inside Next.js (seed script / migrations).
  }
}

export const revalidateAfterChange: CollectionAfterChangeHook = async ({ doc, req }) => {
  if (!req.context?.skipRevalidate) await revalidateSite()
  return doc
}

export const revalidateAfterDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  if (!req.context?.skipRevalidate) await revalidateSite()
  return doc
}

/**
 * On slug change, add a 301 from the old public path to the new one (spec §7f).
 * `pathFor` maps a slug to the public path, e.g. (s) => `/events/${s}`.
 */
export function redirectOnSlugChange(pathFor: (slug: string) => string): CollectionAfterChangeHook {
  return async ({ doc, previousDoc, operation, req }) => {
    if (operation !== 'update' || !previousDoc?.slug || previousDoc.slug === doc.slug) return doc
    // Draft saves don't change the public URL; the redirect is added on publish.
    if (doc._status === 'draft') return doc
    const from = pathFor(previousDoc.slug)
    const to = pathFor(doc.slug)
    const existing = await req.payload.find({
      collection: 'redirects',
      where: { from: { equals: from } },
      limit: 1,
      depth: 0,
      req,
    })
    const data = { from, to: { type: 'custom' as const, url: to }, type: '301' as const }
    if (existing.docs[0]) {
      await req.payload.update({ collection: 'redirects', id: existing.docs[0].id, data, req })
    } else {
      await req.payload.create({ collection: 'redirects', data, req })
    }
    // Point older redirects that led to the old path at the new one, avoiding chains.
    await req.payload.update({
      collection: 'redirects',
      where: { 'to.url': { equals: from } },
      data: { to: { type: 'custom', url: to } },
      req,
    })
    // The page lives at the new path again (e.g. a slug changed back): drop any
    // redirect away from it, which would otherwise loop.
    await req.payload.delete({ collection: 'redirects', where: { from: { equals: to } }, req })
    return doc
  }
}
