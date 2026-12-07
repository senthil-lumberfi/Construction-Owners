/**
 * "Duplicate as Canada event": the data for a Canada-only draft copied from an event's
 * US version. Pure, so it can be unit-tested; the endpoint is
 * src/collections/eventDuplicateCanada.ts.
 *
 * - Everything is copied (text, dates, venue, links, images, media hub news and
 *   videos, section switches, SEO title, description and image), the text going into
 *   the Canada locale.
 * - Not copied: the photo gallery, the featured flag, the custom canonical URL (it
 *   would point Google at the US page) and anything that belongs to the original
 *   (id, timestamps, publish status). RSVPs and subscribers are separate records and
 *   are never copied.
 * - Available in = Canada only, saved as a draft, slug "<US slug>-canada".
 */

type Doc = Record<string, unknown>

/** Fields that belong to the original event or aren't copied (see above). */
const DROP = new Set([
  'id',
  'createdAt',
  'updatedAt',
  'deletedAt',
  '_status',
  'slug',
  'availableIn',
  'gallery',
  'featured',
  'featuredOrder',
  'deleteAttendeeData',
])

/** Array rows get new ids when saved; copying the old ones would clash. */
function withoutRowIds(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((row) => {
      if (!row || typeof row !== 'object') return row
      const { id: _id, ...rest } = row as Doc
      return Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, withoutRowIds(v)]))
    })
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Doc).map(([k, v]) => [k, withoutRowIds(v)]))
  }
  return value
}

export const CANADA_SLUG_SUFFIX = '-canada'

/** The Canada copy's slug: "<US slug>-canada" (the save adds -2, -3… if it's taken). */
export function canadaSlug(usSlug: string): string {
  return `${usSlug.replace(/-canada(-\d+)?$/, '')}${CANADA_SLUG_SUFFIX}`
}

/** Data for the Canada draft, from the event read in the US locale at depth 0. */
export function canadaCopyData(us: Doc): Doc {
  const data: Doc = {}
  for (const [key, value] of Object.entries(us)) {
    if (DROP.has(key)) continue
    data[key] = withoutRowIds(value)
  }
  if (data.meta && typeof data.meta === 'object') {
    const { canonicalURL: _canonical, ...meta } = data.meta as Doc
    data.meta = meta
  }
  return {
    ...data,
    availableIn: ['ca'],
    _status: 'draft',
    slug: canadaSlug(String(us.slug ?? '')),
    featured: false,
    gallery: [],
  }
}
