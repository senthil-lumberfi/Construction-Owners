/**
 * Canada (and any other non-default locale) inherits each localized field from the
 * US until it's changed, like Webflow's secondary locales:
 *
 * - Stored: an inherited field is empty in that locale, so the site shows the US
 *   value by fallback and later US edits show through.
 * - Admin: the editor sees the US value in the input (src/plugins/locale-inheritance).
 * - Save: a value identical to the US one is stored empty again, so it keeps
 *   inheriting; anything else is that locale's own value ("Edited for Canada").
 *
 * The rules here are shared by the save hook and the admin tag. Pure, client-safe.
 */

import { hasRichText } from './hasContent.ts'

/** Field types whose empty string counts as "no value" (the site falls back for ''). */
const TEXTUAL = new Set(['text', 'textarea', 'email', 'code'])

/**
 * Is `value` empty, so the locale inherits the US value? null / undefined, an empty
 * string in a text field, or rich text with nothing in it (an empty editor).
 */
export function inheritsValue(type: string, value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (TEXTUAL.has(type)) return value === ''
  if (type === 'richText') return !hasRichText(value)
  return false
}

/** Plain-data form of a value for comparing: no row ids, ids as strings, stable key order. */
function normalize(value: unknown): unknown {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return String(value)
  if (Array.isArray(value)) return value.map(normalize)
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>
    // A populated relationship or upload compares by its id.
    if ('id' in obj && ('createdAt' in obj || 'updatedAt' in obj)) return normalize(obj.id)
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(obj).sort()) {
      // Array row ids differ between locales; they aren't content.
      if (key === 'id' || obj[key] === undefined) continue
      out[key] = normalize(obj[key])
    }
    return out
  }
  return value
}

/**
 * Same content? Deep-equal for rich text, arrays and groups; ids compared as strings;
 * empty text equals no value; an unset checkbox counts as its default.
 */
export function sameLocaleValue(
  type: string,
  a: unknown,
  b: unknown,
  defaultValue?: unknown,
): boolean {
  if (type === 'checkbox') {
    const d = typeof defaultValue === 'boolean' ? defaultValue : false
    return Boolean(a ?? d) === Boolean(b ?? d)
  }
  const ea = inheritsValue(type, a)
  const eb = inheritsValue(type, b)
  if (ea || eb) return ea && eb
  return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b))
}

/** `doc` at a form path such as `meta.title` or `pinned.0.title`. */
export function valueAtPath(doc: unknown, path: string): unknown {
  let cur: unknown = doc
  for (const part of path.split('.')) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined
    cur = (cur as Record<string, unknown>)[part]
  }
  return cur
}

type StateLike = Record<string, { value?: unknown } | undefined>

/**
 * The rows of the array at `path`, rebuilt from flat admin form state
 * (`quickLinks.0.label`, `quickLinks.0.url`, …). Row ids are left out.
 */
export function rowsFromState(state: StateLike, path: string): Record<string, unknown>[] {
  const rows: Record<string, unknown>[] = []
  const prefix = `${path}.`
  for (const [key, field] of Object.entries(state)) {
    if (!key.startsWith(prefix)) continue
    const [index, ...rest] = key.slice(prefix.length).split('.')
    const i = Number(index)
    if (!Number.isInteger(i) || !rest.length || rest[rest.length - 1] === 'id') continue
    let target = (rows[i] ??= {})
    for (const part of rest.slice(0, -1)) {
      target = (target[part] ??= {}) as Record<string, unknown>
    }
    target[rest[rest.length - 1]] = field?.value
  }
  return Array.from(rows, (r) => r ?? {})
}

/** One row's data as flat sub-field state for adding it to an admin form. */
export function rowState(
  row: Record<string, unknown>,
  prefix = '',
  out: Record<string, { initialValue: unknown; valid: true; value: unknown }> = {},
) {
  for (const [key, value] of Object.entries(row)) {
    if (key === 'id' && !prefix) continue
    const path = `${prefix}${key}`
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      rowState(value as Record<string, unknown>, `${path}.`, out)
    } else {
      out[path] = { initialValue: value, valid: true, value }
    }
  }
  return out
}
