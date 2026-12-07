/**
 * Localization helpers for collection and global fields (US / Canada).
 *
 * - localize(field): per-locale value. A required field stops being a database
 *   NOT NULL and is checked by mustFill() instead, so an empty Canada value can fall
 *   back to the US one, and Canada-only items need their Canada text, not US text.
 * - availableIn: which country sites show the item.
 * - showOnGroup(): per-section "Show on" switches.
 */
import type { CheckboxField, Field, GroupField, SelectField } from 'payload'

import { mustFill } from '@/lib/availability'
import { hasContent } from '@/lib/hasContent'
import { COUNTRIES } from '@/lib/locales'

type ValidateOpts = { req: { locale?: string | null }; data?: unknown; siblingData?: unknown }
type AnyValidate = (value: unknown, opts: ValidateOpts) => true | string | Promise<true | string>

const REQUIRED = 'This field is required.'

const availableOf = (data: unknown) =>
  data && typeof data === 'object' && 'availableIn' in data
    ? (data as { availableIn?: unknown }).availableIn
    : undefined

/** Per-locale version of a field (see the file comment). */
export function localize<T extends Field>(field: T): T {
  const f = { ...field, localized: true } as T & {
    required?: boolean
    validate?: AnyValidate
  }
  const original = f.validate
  const wasRequired = Boolean(f.required)
  if (!wasRequired && !original) return f
  delete f.required
  f.validate = (async (value: unknown, opts: ValidateOpts) => {
    const empty = !hasContent(value as string | null | undefined)
    const needed = mustFill(opts.req?.locale, availableOf(opts.data))
    // Empty here and not needed in this locale: falls back (or isn't shown).
    if (empty && !needed) return true
    if (wasRequired && empty) return REQUIRED
    return original ? original(value, opts) : true
  }) as never
  return f
}

export const AVAILABLE_IN_HELP =
  'Choose which country site shows this. Edit the Canada text with the locale switcher at the top: Canada fields show the US text ("Inherited from US") and follow later US edits until you change them for Canada. In Canada text, give prices in Canadian dollars (CAD) and measurements in metric (km, m², °C), with Canadian spelling (centre, colour, labour).'

/** Which country sites show the item. Not localized. */
export const availableInField: SelectField = {
  name: 'availableIn',
  label: 'Available in',
  type: 'select',
  hasMany: true,
  required: true,
  // New items: both sites. Existing items keep what they have.
  defaultValue: ['us', 'ca'],
  options: COUNTRIES.map((c) => ({ label: c.label, value: c.code })),
  admin: { position: 'sidebar', description: AVAILABLE_IN_HELP },
}

/** A link the sidebar helper checks (see src/components/admin/CountryHelper). */
export interface LinkCheck {
  path: string
  collection: string
  label: string
  titleField: string
}

/**
 * "Available in" plus its sidebar helper: opens single-country items in their own
 * locale and warns about links to items not available in the same country.
 */
export function availability(checks: LinkCheck[] = []): Field[] {
  return [
    availableInField,
    {
      name: 'countryHelper',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: {
          Field: {
            path: '/components/admin/CountryHelper#CountryHelper',
            clientProps: { checks },
          },
        },
      },
    },
  ]
}

export const SHOW_ON_HELP =
  'Choose which country site shows this section. Edit its wording per country with the locale switcher.'

/** One section's switches: a checkbox per country, on by default. */
export function showOnSection(name: string, label: string, condition?: GroupField['admin']): Field {
  return {
    name,
    label,
    type: 'group',
    admin: { hideGutter: true, ...condition },
    fields: [
      {
        type: 'row',
        fields: COUNTRIES.map((c): CheckboxField => ({
          name: c.code,
          label: c.short,
          type: 'checkbox',
          defaultValue: true,
          admin: { width: 'auto' },
        })),
      },
    ],
  }
}

/** "Show on" for a template's optional sections, as one collapsible group. */
export function showOnGroup(sections: Field[], label = 'Show sections on'): Field {
  return {
    name: 'showOn',
    label,
    type: 'group',
    admin: { description: SHOW_ON_HELP },
    fields: sections,
  }
}
