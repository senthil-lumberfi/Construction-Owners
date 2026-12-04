/**
 * One rule for "is there anything to show?", used site-wide so an empty CMS field
 * hides its whole section (title, icon, wrapper) instead of leaving an empty box,
 * a lone heading or placeholder text. Client-safe; no React.
 *
 * Empty means:
 * - null / undefined, or a string that is blank or only spaces;
 * - a placeholder word on its own: "TBA", "TBD", "TBC", "N/A", "NA", "None", "-";
 * - an empty array (no photos, videos, news…), or one whose items are all empty;
 * - rich text with no real content (only empty paragraphs or line breaks);
 * - an object (a relationship or upload) with no fields that have content.
 * Numbers and booleans are content (0 and false included); the caller decides
 * whether a zero count should hide something.
 */

/** Words editors type to mean "nothing here yet"; never shown on the site. */
const PLACEHOLDER = /^(?:tba|tbd|tbc|n\/?a|none|-+|—|–)\.?$/i

type RichNode = { type?: string; text?: string; children?: RichNode[] }

function isRichTextState(v: unknown): v is { root: RichNode } {
  return typeof v === 'object' && v !== null && 'root' in v && typeof v.root === 'object'
}

function richNodeHasText(node: RichNode): boolean {
  if (typeof node.text === 'string') return node.text.trim() !== ''
  if (node.type === 'linebreak' || node.type === 'tab') return false
  // A node without children that isn't text (an upload, embed or rule) is content.
  if (!Array.isArray(node.children)) return node.type !== undefined
  return node.children.some(richNodeHasText)
}

/**
 * True when rich text has real content. Accepts Payload's Lexical JSON
 * (`{ root: { children: [...] } }`) or an HTML string ("<p><br></p>" is empty).
 */
export function hasRichText(value: unknown): boolean {
  if (value == null) return false
  if (typeof value === 'string') {
    const text = value
      .replace(/<(img|video|iframe|embed|object|svg)\b/gi, ' x ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;|&#160;/gi, ' ')
    return !isEmpty(text)
  }
  if (isRichTextState(value)) return richNodeHasText(value.root)
  return false
}

export function isEmpty(value: unknown): boolean {
  if (value == null) return true
  if (typeof value === 'string') {
    const t = value.trim()
    return t === '' || PLACEHOLDER.test(t)
  }
  if (typeof value === 'number') return Number.isNaN(value)
  if (typeof value === 'boolean') return false
  if (Array.isArray(value)) return value.every(isEmpty)
  if (isRichTextState(value)) return !hasRichText(value)
  if (value instanceof Date) return Number.isNaN(value.getTime())
  if (typeof value === 'object') return Object.values(value).every(isEmpty)
  return false
}

export function hasContent(value: unknown): boolean {
  return !isEmpty(value)
}

/** The trimmed text, or null when it's empty (see `isEmpty`). */
export function text(value: string | null | undefined): string | null {
  return isEmpty(value) ? null : value!.trim()
}

/**
 * Joins the parts that have content, so a missing city or venue never leaves
 * "· ·" or ", ," behind: `joinParts(['Mar 3–5', '', 'Las Vegas'])` → "Mar 3–5, Las Vegas".
 */
export function joinParts(parts: (string | null | undefined | false)[], separator = ', '): string {
  return parts
    .filter((p): p is string => typeof p === 'string' && hasContent(p))
    .map((p) => p.trim())
    .join(separator)
}

/**
 * Structured data without empty properties: drops empty strings, nulls, empty
 * arrays and objects left with nothing in them (recursively).
 */
export function compact<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(compact).filter((v) => !isEmpty(v)) as T
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      const c = compact(v)
      if (!isEmpty(c)) out[k] = c
    }
    return out as T
  }
  return value
}
