/**
 * Admin list views follow the admin's Locale (the switch at the top):
 *
 * - Country: collections with "Available in" list only the items available on the
 *   chosen locale's site (Canada: availableIn has "ca"; United States: "us"). A
 *   "Show all countries" switch above the list turns this off for that collection
 *   (remembered in a cookie: src/components/admin/CountryListToggle).
 * - Title and other text columns: in Canada, a field left empty inherits the US
 *   one, so the list shows the US text with a small "(US text)" hint instead of
 *   "<No Event name>" (src/components/admin/InheritedTitleCell). Only the list
 *   response changes; nothing is stored.
 * - Search: in Canada, the list search matches the title as shown, i.e. the Canada
 *   title, or the US title where Canada's is empty.
 *
 * Only the admin is affected: the list view (Payload applies `baseFilter` there and in
 * the rich-text link picker) and the REST reads its columns make for related titles.
 * The site and scripts are unchanged.
 */
import type {
  CollectionAfterOperationHook,
  CollectionBeforeOperationHook,
  CollectionConfig,
  Config,
  Field,
  Where,
} from 'payload'

import { hasContent } from '../lib/hasContent.ts'
import { DEFAULT_LOCALE, countryOf } from '../lib/locales.ts'

/** Cookie set by "Show all countries" (per collection). */
export const showAllCookie = (slug: string) => `coe-list-all-${slug}`
/** On a list row: the columns filled from the US (read by InheritedTitleCell). */
export const FROM_US = '_fromUs'

type AnyField = {
  type: string
  name?: string
  localized?: boolean
  fields?: Field[]
  tabs?: { name?: string; fields: Field[] }[]
}

/** A top-level data field by name, looking inside rows, collapsibles and unnamed tabs. */
function topField(fields: Field[], name: string): AnyField | null {
  for (const f of fields as AnyField[]) {
    if (f.name === name) return f
    if (!f.name && Array.isArray(f.fields)) {
      const found = topField(f.fields, name)
      if (found) return found
    }
    if (f.type === 'tabs' && Array.isArray(f.tabs)) {
      for (const tab of f.tabs) {
        if (tab.name) continue
        const found = topField(tab.fields, name)
        if (found) return found
      }
    }
  }
  return null
}

const isOtherLocale = (locale: unknown) =>
  typeof locale === 'string' && locale !== DEFAULT_LOCALE && locale !== 'all'

function showsAll(headers: Headers | undefined, slug: string): boolean {
  const cookie = headers?.get('cookie') ?? ''
  return cookie.split(/;\s*/).includes(`${showAllCookie(slug)}=1`)
}

/**
 * The list search is `{ field: { like } }`; in Canada it also matches the US value
 * where the Canada one is empty (inherited).
 */
export function inheritSearch(where: unknown, localized: Set<string>): unknown {
  if (Array.isArray(where)) return where.map((w) => inheritSearch(w, localized))
  if (!where || typeof where !== 'object') return where
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(where as Record<string, unknown>)) {
    if (key === 'and' || key === 'or') {
      out[key] = inheritSearch(value, localized)
      continue
    }
    const cond = value as Record<string, unknown> | null
    if (localized.has(key) && cond && typeof cond === 'object' && 'like' in cond) {
      const like = { like: cond.like }
      // Several keys can't share one object; wrap in `and` with the rest.
      out.and = [
        ...((out.and as unknown[]) ?? []),
        {
          or: [
            { [key]: like },
            { and: [{ [key]: { exists: false } }, { [`${key}.${DEFAULT_LOCALE}`]: like }] },
          ],
        },
      ]
      continue
    }
    out[key] = value
  }
  return out
}

function withCountryList(c: CollectionConfig): CollectionConfig {
  const prev = c.admin?.baseFilter ?? c.admin?.baseListFilter
  return {
    ...c,
    admin: {
      ...c.admin,
      baseFilter: async (args) => {
        const own = prev ? await prev(args) : null
        const locale = args.req.locale
        if (!locale || locale === 'all' || showsAll(args.req.headers, c.slug)) return own
        const country: Where = { availableIn: { in: [countryOf(locale)] } }
        return own ? { and: [own, country] } : country
      },
      components: {
        ...c.admin?.components,
        beforeListTable: [
          {
            path: '/components/admin/CountryListToggle#CountryListToggle',
            clientProps: { cookie: showAllCookie(c.slug) },
          },
          ...(c.admin?.components?.beforeListTable ?? []),
        ],
      },
    },
  }
}

/** Top-level localized text fields (the ones a list column can show empty in Canada). */
function localizedTextFields(fields: Field[], out: AnyField[] = []): AnyField[] {
  for (const f of fields as AnyField[]) {
    if (f.name) {
      if (f.localized && TEXT_TYPES.has(f.type)) out.push(f)
    } else if (Array.isArray(f.fields)) {
      localizedTextFields(f.fields, out)
    } else if (f.type === 'tabs' && Array.isArray(f.tabs)) {
      for (const tab of f.tabs) if (!tab.name) localizedTextFields(tab.fields, out)
    }
  }
  return out
}
const TEXT_TYPES = new Set(['text', 'textarea', 'email'])

function withInheritedText(c: CollectionConfig, textFields: AnyField[]): CollectionConfig {
  const names = textFields.map((f) => f.name!)
  const title = c.admin?.useAsTitle ?? 'id'
  const localized = new Set(
    (c.admin?.listSearchableFields ?? [title]).filter((n) => names.includes(n)),
  )

  const beforeOperation: CollectionBeforeOperationHook = ({ args, operation, req }) => {
    if (operation !== 'read' || !localized.size || !isOtherLocale(req.locale)) return args
    const a = args as { where?: Where }
    if (!a.where) return args
    return { ...args, where: inheritSearch(a.where, localized) as Where }
  }

  // The admin list reads without fallback, so inherited text comes back empty.
  const afterOperation: CollectionAfterOperationHook = async ({ args, operation, req, result }) => {
    if (operation !== 'find' || !isOtherLocale(req.locale)) return result
    // The admin list view (it asks for lock status) and the admin's REST reads of chosen
    // fields (list columns showing a related item's title): Payload doesn't fall back
    // to the US for selected fields. The site and scripts are left alone.
    const a = args as {
      includeLockStatus?: boolean
      overrideAccess?: boolean
      draft?: boolean
      select?: unknown
    }
    const adminRead = a.includeLockStatus || (req.payloadAPI === 'REST' && Boolean(a.select))
    if (!adminRead || a.overrideAccess !== false) return result
    const docs = (result as { docs?: Record<string, unknown>[] }).docs ?? []
    const isEmpty = (v: unknown) => !hasContent(v as string | null | undefined)
    // Columns shown (the list selects only those) that are empty in some row.
    const shown = names.filter((n) => docs.some((d) => n in d && isEmpty(d[n])))
    if (!shown.length) return result
    const ids = docs.filter((d) => shown.some((n) => n in d && isEmpty(d[n]))).map((d) => d.id)
    const us = await req.payload.find({
      collection: c.slug as never,
      locale: DEFAULT_LOCALE,
      fallbackLocale: false,
      depth: 0,
      draft: a.draft,
      pagination: false,
      overrideAccess: true,
      select: Object.fromEntries(shown.map((n) => [n, true])) as never,
      where: { id: { in: ids } },
      req,
    })
    const byId = new Map(
      (us.docs as unknown as Record<string, unknown>[]).map((d) => [String(d.id), d]),
    )
    for (const d of docs) {
      const usDoc = byId.get(String(d.id))
      if (!usDoc) continue
      const filled: string[] = []
      for (const n of shown) {
        if (n in d && isEmpty(d[n]) && !isEmpty(usDoc[n])) {
          d[n] = usDoc[n]
          filled.push(n)
        }
      }
      if (filled.length) d[FROM_US] = filled
    }
    return result
  }

  // Their list cells show the "(US text)" hint.
  for (const f of textFields as (AnyField & {
    admin?: { components?: Record<string, unknown> }
  })[]) {
    if (f.admin?.components?.Cell) continue
    f.admin = {
      ...f.admin,
      components: {
        ...f.admin?.components,
        Cell: '/components/admin/InheritedTitleCell#InheritedTitleCell',
      },
    }
  }

  return {
    ...c,
    hooks: {
      ...c.hooks,
      beforeOperation: [...(c.hooks?.beforeOperation ?? []), beforeOperation],
      afterOperation: [...(c.hooks?.afterOperation ?? []), afterOperation],
    },
  }
}

/** Payload plugin. */
export const adminLocaleLists =
  () =>
  (config: Config): Config => ({
    ...config,
    collections: (config.collections ?? []).map((c) => {
      let out = c
      if (topField(c.fields, 'availableIn')) out = withCountryList(out)
      const textFields = localizedTextFields(c.fields)
      if (textFields.length) out = withInheritedText(out, textFields)
      return out
    }),
  })
