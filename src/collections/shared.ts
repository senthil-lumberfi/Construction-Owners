/**
 * Shared access rules, fields and hooks for the Payload collections.
 * Roles: admin (everything, incl. visitor data) and editor (content only).
 */
import { APIError } from 'payload'
import type {
  Access,
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeDeleteHook,
  CollectionSlug,
  Field,
  FieldHook,
  PayloadRequest,
  Where,
} from 'payload'

import { slugify } from '@/lib/format'
import { isAvailableIn } from '@/lib/availability'
import { docPath, type DocKind } from '@/lib/locale-paths'
import { DEFAULT_LOCALE, LOCALE_CODES, countryOf, isLocale, type Locale } from '@/lib/locales'

import { localize } from './localize'

type RoleUser = { role?: string | null } | null | undefined

export const isAdmin = (user: RoleUser) => user?.role === 'admin'
export const isStaff = (user: RoleUser) => user?.role === 'admin' || user?.role === 'editor'

export const adminOnly: Access = ({ req }) => isAdmin(req.user as RoleUser)
export const staffOnly: Access = ({ req }) => isStaff(req.user as RoleUser)
export const anyone: Access = () => true

/** Drafts: the public sees published documents only. */
export const publishedOrStaff: Access = ({ req }) =>
  isStaff(req.user as RoleUser) ? true : { _status: { equals: 'published' } }

/**
 * Fills an empty slug from another field (e.g. name), normalizes it, and makes it
 * unique in the collection by adding -2, -3… (spec §7f). Slugs are per locale and
 * unique within a locale. In a non-default locale an empty slug stays empty: Canada
 * inherits the US slug until its own slug is typed (src/lib/locale-inherit.ts).
 */
const formatSlug =
  (from: string): FieldHook =>
  async ({ value, data, originalDoc, collection, req }) => {
    const own = data?.[from]
    const typed = typeof value === 'string' && value.trim()
    const defaultLocale = !req.locale || req.locale === DEFAULT_LOCALE || req.locale === 'all'
    if (!defaultLocale && !typed) return value
    const source = own ?? originalDoc?.[from]
    const base =
      typeof value === 'string' && value.trim()
        ? slugify(value)
        : typeof source === 'string'
          ? slugify(source)
          : ''
    if (!base || !collection) return base || value
    const id = originalDoc?.id
    const taken = async (candidate: string) =>
      (
        await req.payload.count({
          collection: collection.slug as CollectionSlug,
          where: {
            and: [{ slug: { equals: candidate } }, ...(id ? [{ id: { not_equals: id } }] : [])],
          },
          req,
        })
      ).totalDocs > 0
    let candidate = base
    for (let n = 2; await taken(candidate); n++) candidate = `${base}-${n}`
    return candidate
  }

/**
 * URL slug. In the admin it fills in from `from` as the editor types on a new
 * document (SlugField component, with an Edit/Lock toggle for a custom slug);
 * on save an empty slug is generated, and duplicates get -2, -3….
 */
export function slugField(from = 'name'): Field {
  return localize({
    name: 'slug',
    type: 'text',
    required: true,
    unique: true,
    index: true,
    admin: {
      position: 'sidebar',
      components: {
        Field: { path: '/components/admin/SlugField#SlugField', clientProps: { from } },
      },
    },
    hooks: { beforeValidate: [formatSlug(from)] },
  })
}

/** A delete that would break other content: shown to the editor as-is (not "Something went wrong"). */
export function blockDelete(message: string): never {
  throw new APIError(message, 400, undefined, true)
}

/** "1 city", "3 cities", "2 events". */
const plural = (n: number, one: string) =>
  `${n} ${n === 1 ? one : /[^aeiou]y$/.test(one) ? `${one.slice(0, -1)}ies` : `${one}s`}`

/** "3 events and 1 guide" from [[3,'event'],[1,'guide']], skipping zeros. */
export function usageList(counts: [number, string][]): string {
  const parts = counts.filter(([n]) => n > 0).map(([n, label]) => plural(n, label))
  return parts.length > 1
    ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`
    : (parts[0] ?? '')
}

/** A relationship field that still points at the document being deleted. */
export type DeleteUsage = {
  collection: CollectionSlug
  /** Field path, e.g. `city` or `filter.segments`. */
  field: string
  hasMany?: boolean
  label: string
}

/**
 * Documents in `c.collection` that use `id`: the saved (published) version plus,
 * for collections with drafts, the latest unpublished draft, counted once each.
 */
async function usedBy(req: PayloadRequest, c: DeleteUsage, id: number | string) {
  const cond = c.hasMany ? { in: [id] } : { equals: id }
  const ids = new Set<string>()
  const main = await req.payload.find({
    collection: c.collection,
    where: { [c.field]: cond } as Where,
    pagination: false,
    depth: 0,
    select: {},
    req,
  })
  for (const d of main.docs) ids.add(String(d.id))
  if (req.payload.collections[c.collection]?.config.versions?.drafts) {
    const drafts = await req.payload.findVersions({
      collection: c.collection,
      where: { and: [{ [`version.${c.field}`]: cond }, { latest: { equals: true } }] } as Where,
      pagination: false,
      depth: 0,
      req,
    })
    for (const v of drafts.docs) {
      const parent = v.parent as unknown
      ids.add(
        String(parent && typeof parent === 'object' ? (parent as { id: unknown }).id : parent),
      )
    }
  }
  return ids.size
}

/**
 * Blocks deleting a segment, state or city that content still uses (the database
 * would otherwise leave events without one, or refuse with a foreign-key error).
 */
export function blockDeleteWhileUsed(
  kind: string,
  usages: DeleteUsage[],
  fix: string,
): CollectionBeforeDeleteHook {
  return async ({ id, req, collection }) => {
    const counts = await Promise.all(
      usages.map(async (c) => [await usedBy(req, c, id), c.label] as [number, string]),
    )
    const used = usageList(counts)
    if (!used) return
    const doc = await req.payload.findByID({
      collection: collection.slug as CollectionSlug,
      id,
      depth: 0,
      req,
    })
    const title =
      (doc as { name?: string; label?: string }).name ?? (doc as { label?: string }).label ?? kind
    blockDelete(`“${title}” is used by ${used}, so it can’t be deleted. ${fix}`)
  }
}

const slugsKey = (collection: string, id: number | string) =>
  `slugsBeforeDelete:${collection}:${id}`

/**
 * Before a delete, remember the document's slug in every locale: the delete itself
 * only sees the slug of the locale it runs in, and a Canada slug of its own would
 * otherwise keep its redirects (see cleanRedirectsOnDelete).
 */
export const rememberSlugsOnDelete: CollectionBeforeDeleteHook = async ({
  id,
  req,
  collection,
}) => {
  const doc = await req.payload
    .findByID({
      collection: collection.slug as CollectionSlug,
      id,
      locale: 'all',
      depth: 0,
      req,
    })
    .catch(() => null)
  const slug = (doc as { slug?: unknown } | null)?.slug
  if (slug && typeof slug === 'object') req.context[slugsKey(collection.slug, id)] = slug
}

/** The page's path in each locale: its own slug there, or the US slug it falls back to. */
export function pathsPerLocale(
  kind: DocKind,
  slugs: Partial<Record<Locale, string | null | undefined>>,
): string[] {
  return LOCALE_CODES.flatMap((l) => {
    const slug = slugs[l] || slugs[DEFAULT_LOCALE]
    return slug ? [docPath(kind, slug, l)] : []
  })
}

/**
 * After a delete, drop redirects that lead to the deleted page (they would 404),
 * whether they point at its address in any locale or at the document itself.
 */
export function cleanRedirectsOnDelete(kind: DocKind): CollectionAfterDeleteHook {
  return async ({ id, doc, req, collection }) => {
    const remembered = req.context[slugsKey(collection.slug, id)] as
      Partial<Record<Locale, string | null>> | undefined
    // Without remembered slugs (the lookup failed): the slug the delete saw, as before.
    const paths = remembered
      ? pathsPerLocale(kind, remembered)
      : doc?.slug
        ? LOCALE_CODES.map((l) => docPath(kind, doc.slug, l))
        : []
    if (paths.length) {
      await req.payload.delete({
        collection: 'redirects',
        where: { 'to.url': { in: paths } },
        req,
      })
    }
    await req.payload.delete({
      collection: 'redirects',
      where: {
        and: [
          { 'to.reference.relationTo': { equals: collection.slug } },
          { 'to.reference.value': { equals: doc.id } },
        ],
      },
      req,
    })
    return doc
  }
}

/** Groups in the admin sidebar. */
export const GROUP = {
  content: 'Content',
  homepage: 'Homepage',
  leads: 'Leads',
  marketing: 'Marketing',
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
    // Route handlers sit outside the layouts: the banner lists the spots fetch.
    revalidatePath('/api/banner-rotation')
    revalidatePath('/api/home-banner-rotation')
    for (const locale of LOCALE_CODES) {
      revalidatePath(`/api/banner-rotation/${locale}`)
      revalidatePath(`/api/home-banner-rotation/${locale}`)
    }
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

/** Adds (or repoints) a 301 from `from` to `to`, avoiding chains and loops. */
async function upsertRedirect(req: PayloadRequest, from: string, to: string) {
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
}

/**
 * On slug change, add a 301 from the old public path to the new one (spec §7f),
 * for the locale being edited only (e.g. /ca/events/old → /ca/events/new). When the
 * default (US) slug changes, locales that show it by fallback (no slug of their own)
 * get the same move under their own prefix.
 */
export function redirectOnSlugChange(kind: DocKind): CollectionAfterChangeHook {
  return async ({ doc, previousDoc, operation, req, collection }) => {
    if (operation !== 'update' || !doc.slug) return doc
    // Draft saves don't change the public URL; the redirect is added on publish.
    if (doc._status === 'draft') return doc
    const locale = isLocale(req.locale) ? req.locale : DEFAULT_LOCALE
    // A locale without its own slug was served at the US slug (fallback).
    let previousSlug: string | null | undefined = previousDoc?.slug
    if (!previousSlug && locale !== DEFAULT_LOCALE) {
      const us = await req.payload.findByID({
        collection: collection.slug as CollectionSlug,
        id: doc.id,
        locale: DEFAULT_LOCALE,
        depth: 0,
        req,
      })
      previousSlug = (us as { slug?: string | null }).slug
    }
    if (!previousSlug || previousSlug === doc.slug) return doc
    const moves: Locale[] = [locale]
    if (locale === DEFAULT_LOCALE) {
      for (const other of LOCALE_CODES.filter((l) => l !== DEFAULT_LOCALE)) {
        if (!isAvailableIn(doc.availableIn, countryOf(other))) continue
        const own = await req.payload.findByID({
          collection: collection.slug as CollectionSlug,
          id: doc.id,
          locale: other,
          fallbackLocale: false,
          depth: 0,
          req,
        })
        if (!(own as { slug?: string | null }).slug) moves.push(other)
      }
    }
    for (const l of moves) {
      await upsertRedirect(req, docPath(kind, previousSlug, l), docPath(kind, doc.slug, l))
    }
    return doc
  }
}
