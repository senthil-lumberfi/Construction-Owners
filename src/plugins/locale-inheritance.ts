/**
 * Webflow-style locales: Canada inherits every localized field from the US until it
 * is changed (rules in src/lib/locale-inherit.ts). For every localized field of every
 * collection and global, including the ones plugins add (SEO):
 *
 * - beforeRead: when the admin opens a document in Canada (no fallback, access
 *   checked), empty Canada fields get the US value, so the editor sees real,
 *   editable US text. The site reads with fallback and is unaffected.
 * - beforeChange (field hook): saving in Canada stores a value identical to the US
 *   one as empty, so it keeps inheriting later US edits. Changed values are kept.
 *   Canada-only items keep their Canada text as is (nothing to inherit on the site).
 * - The admin tag under the input ("Inherited from US" / "Edited for Canada", with
 *   "Reset to US"): src/components/admin/LocaleInherit.
 *
 * Saving in Canada never writes US values: Payload stores only the edited locale.
 * Labels and schema are unchanged, so no migration.
 */
import { randomBytes } from 'node:crypto'

import type {
  CollectionBeforeReadHook,
  CustomComponent,
  Config,
  Field,
  FieldHook,
  GlobalBeforeReadHook,
  Tab,
} from 'payload'

import { mustFill } from '../lib/availability'
import { inheritsValue, sameLocaleValue } from '../lib/locale-inherit'
import { DEFAULT_LOCALE } from '../lib/locales'

type Doc = Record<string, unknown>
/** The parts of a field config this plugin reads or sets (fields vary by type). */
type AnyField = {
  type: string
  name?: string
  localized?: boolean
  fields?: Field[]
  tabs?: Tab[]
  blocks?: { slug: string; fields: Field[] }[]
  defaultValue?: unknown
  hooks?: Record<string, unknown> & { beforeChange?: FieldHook[] }
  admin?: Record<string, unknown> & {
    components?: Record<string, unknown> & { afterInput?: CustomComponent[] }
  }
}

/** Field types whose admin input renders `afterInput` (where the tag goes). */
const TAGGED = new Set([
  'text',
  'textarea',
  'email',
  'number',
  'checkbox',
  'date',
  'select',
  'radio',
  'relationship',
  'array',
  'code',
  'json',
])

const TAG_PATH = '/components/admin/LocaleInherit#LocaleInherit'

const isOtherLocale = (locale: unknown): locale is string =>
  typeof locale === 'string' && locale !== 'all' && locale !== DEFAULT_LOCALE

const availableOf = (doc: unknown) =>
  doc && typeof doc === 'object' && 'availableIn' in doc
    ? (doc as { availableIn?: unknown }).availableIn
    : undefined

/** Array rows copied from the US keep the US row ids; rows need ids of their own. */
function ownRowIds(type: string, value: unknown, us: unknown): unknown {
  if (type !== 'array' || !Array.isArray(value)) return value
  const usIds = new Set(Array.isArray(us) ? us.map((r) => (r as Doc)?.id) : [])
  return value.map((row) =>
    row && typeof row === 'object' && usIds.has((row as Doc).id)
      ? { ...(row as Doc), id: randomBytes(12).toString('hex') }
      : row,
  )
}

function inheritOnSave(type: string, defaultValue: unknown): FieldHook {
  return ({ value, req, field, data, originalDoc, siblingDocWithLocales }) => {
    if (value === undefined || !isOtherLocale(req.locale)) return value
    const name = (field as AnyField).name
    const stored = name ? (siblingDocWithLocales as Doc | undefined)?.[name] : undefined
    // Nothing saved yet (a new document): nothing to inherit from.
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return value
    const us = (stored as Doc)[DEFAULT_LOCALE]
    if (mustFill(req.locale, availableOf(data) ?? availableOf(originalDoc))) {
      return ownRowIds(type, value, us)
    }
    if (sameLocaleValue(type, value, us, defaultValue)) return null
    return ownRowIds(type, value, us)
  }
}

/** Adds the save rule and the admin tag to every localized field (in copies). */
function withInheritance(fields: Field[]): { fields: Field[]; localized: boolean } {
  let localized = false
  const visit = (list: Field[]): Field[] =>
    list.map((original) => {
      const field = { ...original } as AnyField
      if (field.type === 'tabs' && Array.isArray(field.tabs)) {
        field.tabs = field.tabs.map((tab) => ({ ...tab, fields: visit(tab.fields) }))
        return field as Field
      }
      if (field.localized && field.name) {
        localized = true
        const type = field.type
        field.hooks = {
          ...field.hooks,
          beforeChange: [
            ...(field.hooks?.beforeChange ?? []),
            inheritOnSave(type, field.defaultValue),
          ],
        }
        if (TAGGED.has(type)) {
          const defaultValue =
            typeof field.defaultValue === 'function' ? undefined : field.defaultValue
          field.admin = {
            ...field.admin,
            components: {
              ...field.admin?.components,
              afterInput: [
                ...(field.admin?.components?.afterInput ?? []),
                { path: TAG_PATH, clientProps: { kind: type, defaultValue } },
              ],
            },
          }
        }
        // Everything inside a localized field belongs to it (one value per locale).
        return field as Field
      }
      if (Array.isArray(field.fields)) field.fields = visit(field.fields)
      if (Array.isArray(field.blocks)) {
        field.blocks = field.blocks.map((b) => ({ ...b, fields: visit(b.fields) }))
      }
      return field as Field
    })
  const out = visit(fields)
  return { fields: out, localized }
}

/** Copies the US value into empty values of `locale` in a raw (all-locales) document. */
function fillFromDefault(fields: Field[], doc: unknown, locale: string) {
  if (!doc || typeof doc !== 'object') return
  const d = doc as Doc
  for (const f of fields as AnyField[]) {
    if (f.type === 'tabs' && Array.isArray(f.tabs)) {
      for (const tab of f.tabs) {
        const named = 'name' in tab && tab.name
        fillFromDefault(tab.fields, named ? d[tab.name as string] : d, locale)
      }
      continue
    }
    if (!f.name) {
      if (Array.isArray(f.fields)) fillFromDefault(f.fields, d, locale)
      continue
    }
    const value = d[f.name]
    if (f.localized) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) continue
      const perLocale = value as Doc
      const us = perLocale[DEFAULT_LOCALE]
      if (inheritsValue(f.type, perLocale[locale]) && !inheritsValue(f.type, us)) {
        perLocale[locale] = structuredClone(us)
      }
      continue
    }
    if (f.type === 'group' && Array.isArray(f.fields)) {
      fillFromDefault(f.fields, value, locale)
    } else if (f.type === 'array' && Array.isArray(f.fields) && Array.isArray(value)) {
      for (const row of value) fillFromDefault(f.fields, row, locale)
    } else if (f.type === 'blocks' && Array.isArray(value)) {
      for (const row of value as Doc[]) {
        const block = f.blocks?.find((b) => b.slug === row?.blockType)
        if (block) fillFromDefault(block.fields, row, locale)
      }
    }
  }
}

/**
 * Only the admin's document view reads without fallback and with access checks
 * (internal reads use overrideAccess), so that's when inherited values are shown.
 */
function fillOnRead(fields: Field[]): CollectionBeforeReadHook & GlobalBeforeReadHook {
  return (({ doc, req, overrideAccess }) => {
    if (overrideAccess !== false || req.fallbackLocale !== false) return doc
    if (!isOtherLocale(req.locale)) return doc
    fillFromDefault(fields, doc, req.locale)
    return doc
  }) as CollectionBeforeReadHook & GlobalBeforeReadHook
}

/** Payload plugin: put after the plugins that add localized fields (SEO). */
export const localeInheritance =
  () =>
  (config: Config): Config => {
    for (const entity of [...(config.collections ?? []), ...(config.globals ?? [])]) {
      const { fields, localized } = withInheritance(entity.fields)
      if (!localized) continue
      entity.fields = fields
      const hooks = (entity.hooks ?? {}) as { beforeRead?: unknown[] }
      entity.hooks = {
        ...entity.hooks,
        beforeRead: [...(hooks.beforeRead ?? []), fillOnRead(fields)],
      } as never
    }
    return config
  }
