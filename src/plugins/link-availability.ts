/**
 * Adds the "isn't on the Canada site" warning (src/components/admin/LinkAvailability)
 * under every picker that points at a collection with "Available in" (events,
 * segments, guides, states and provinces, cities, banners, pages), in those
 * collections and in the globals, including fields inside groups, tabs, rows and
 * arrays. Records (visitors, RSVPs, the email log) aren't per site and get none.
 * Runs after locale-inheritance, so the warning sits under the "Inherited from US"
 * tag. Fields that already have the component are left as they are. Schema
 * unchanged, so no migration.
 */
import type { CollectionConfig, Config, CustomComponent, Field } from 'payload'

const PATH = '/components/admin/LinkAvailability#LinkAvailability'

type AnyField = {
  type: string
  name?: string
  relationTo?: unknown
  custom?: Record<string, unknown> & { linkWarning?: Record<string, unknown> }
  fields?: Field[]
  tabs?: { fields: Field[] }[]
  blocks?: { slug: string; fields: Field[] }[]
  admin?: Record<string, unknown> & {
    components?: Record<string, unknown> & { afterInput?: CustomComponent[] }
  }
}

const hasComponent = (list: CustomComponent[] | undefined) =>
  (list ?? []).some((c) => (typeof c === 'string' ? c : c && c.path) === PATH)

/** Does this field list (at any depth) have the "Available in" field? */
function hasAvailableIn(fields: Field[]): boolean {
  return (fields as AnyField[]).some(
    (f) =>
      f.name === 'availableIn' ||
      (Array.isArray(f.fields) && f.name === undefined && hasAvailableIn(f.fields)) ||
      (f.type === 'tabs' && (f.tabs ?? []).some((t) => hasAvailableIn(t.fields))),
  )
}

function withWarnings(fields: Field[], targets: Set<string>): Field[] {
  return fields.map((original) => {
    const field = { ...original } as AnyField
    if (field.type === 'tabs' && Array.isArray(field.tabs)) {
      field.tabs = field.tabs.map((tab) => ({ ...tab, fields: withWarnings(tab.fields, targets) }))
      return field as Field
    }
    if (
      field.type === 'relationship' &&
      typeof field.relationTo === 'string' &&
      targets.has(field.relationTo) &&
      !hasComponent(field.admin?.components?.afterInput)
    ) {
      field.admin = {
        ...field.admin,
        components: {
          ...field.admin?.components,
          afterInput: [
            ...(field.admin?.components?.afterInput ?? []),
            {
              path: PATH,
              // `custom.linkWarning` adds props, e.g. { hero: true } on the Home hero event.
              clientProps: { relationTo: field.relationTo, ...field.custom?.linkWarning },
            },
          ],
        },
      }
      return field as Field
    }
    if (Array.isArray(field.fields)) field.fields = withWarnings(field.fields, targets)
    if (Array.isArray(field.blocks)) {
      field.blocks = field.blocks.map((b) => ({ ...b, fields: withWarnings(b.fields, targets) }))
    }
    return field as Field
  })
}

/** Payload plugin: put after the plugins that add fields. */
export const linkAvailability =
  () =>
  (config: Config): Config => {
    const collections: CollectionConfig[] = config.collections ?? []
    const targets = new Set(collections.filter((c) => hasAvailableIn(c.fields)).map((c) => c.slug))
    // Site content only: items with "Available in" and the globals (home, site
    // settings). Records such as RSVPs and visitors aren't shown per site.
    for (const c of collections) if (targets.has(c.slug)) c.fields = withWarnings(c.fields, targets)
    for (const g of config.globals ?? []) g.fields = withWarnings(g.fields, targets)
    return config
  }
