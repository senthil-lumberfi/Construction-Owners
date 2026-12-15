/**
 * Sponsor / ad banners (Marketing → Banners). Every live banner rotates through every
 * banner spot on the site: the browser picks one per spot on each page load, weighted
 * (src/lib/banners.ts, src/components/banners). The homepage spot uses them when Home
 * settings → Homepage banner says so. Labels and help text live in src/admin-help.ts.
 */
import type {
  CollectionConfig,
  DateFieldValidation,
  Field,
  NumberFieldSingleValidation,
  TextFieldSingleValidation,
  UploadFieldSingleValidation,
} from 'payload'

import { MAX_WEIGHT, MIN_WEIGHT } from '@/lib/banners'
import { hasContent } from '@/lib/hasContent'
import { GROUP, anyone, revalidateAfterChange, revalidateAfterDelete, staffOnly } from './shared'
import { availability, localize } from './localize'

type Sib = { kind?: 'image' | 'text'; brand?: 'wordmark' | 'logo' | null } & Record<string, unknown>
/** Admin condition: (document data, sibling data). */
type When = (data: unknown, sib: Sib) => boolean
const isImage: When = (_, sib) => (sib?.kind ?? 'image') === 'image'
const isText: When = (_, sib) => sib?.kind === 'text'
// A text ad's brand: the logo text (default, also when empty) or an uploaded logo.
const isLogo: When = (_, sib) => sib?.brand === 'logo'
const isWordmark: When = (_, sib) => sib?.brand !== 'logo'

export const LINK_URL_ERROR =
  'Use a full address starting with https://, or a site path like /events.'
const linkUrl: TextFieldSingleValidation = (value) => {
  const v = (value ?? '').trim()
  if (!v) return true
  if (v.startsWith('/') && !v.startsWith('//')) return true
  try {
    return /^https?:$/.test(new URL(v).protocol) ? true : LINK_URL_ERROR
  } catch {
    return LINK_URL_ERROR
  }
}

const wholeWeight: NumberFieldSingleValidation = (value) =>
  typeof value === 'number' && Number.isInteger(value) && value >= MIN_WEIGHT && value <= MAX_WEIGHT
    ? true
    : `Use a whole number from ${MIN_WEIGHT} to ${MAX_WEIGHT}.`

const endAfterStart: DateFieldValidation = (value, { siblingData }) => {
  const start = (siblingData as { startDate?: string | null })?.startDate
  if (!value || !start) return true
  return String(value).slice(0, 10) >= String(start).slice(0, 10)
    ? true
    : 'The end date is before the start date.'
}

/** The admin list columns of Banners. */
const BANNER_COLUMNS = [
  'name',
  'kind',
  'availableIn',
  'active',
  'weight',
  'startDate',
  'endDate',
  'sponsor',
]

const dayOnly = { date: { pickerAppearance: 'dayOnly' as const } }

/**
 * The fields of a banner, shared by Banners (site-wide) and the homepage banner in Home
 * settings: same layout, checks and defaults. Only the image fields are named per use.
 * US / Canada: a Banner has "Available in" and Canada wording (alt text, text-ad text,
 * link); the homepage banner is per country as a whole (every field, so Canada can
 * have its own banner), each empty Canada field inheriting the US one.
 */
export function bannerFields(opts: {
  /** The full-width image (required for image banners). */
  wide: string
  /** The optional image for narrow spots (sidebar, phones). */
  narrow: string
  requiredMessage: string
  /**
   * 'collection': a banner of its own (internal name; Active, dates and Weight in the
   * sidebar). 'embedded': part of another form (no name, Active or Weight; dates inline).
   */
  layout: 'collection' | 'embedded'
  /** When the fields apply at all: hidden and left unchecked otherwise. */
  inUse?: When
}): Field[] {
  // Conditions only where there is something to check: a condition on a required field
  // makes its database column nullable.
  const inUse = opts.inUse
  const used: When | undefined = inUse
  const both = (c: When): When => (inUse ? (data, sib) => inUse(data, sib) && c(data, sib) : c)
  // The checks skip fields that are hidden (other type, or not in use).
  const skip = (sib: unknown) => (inUse ? !inUse(undefined, sib as Sib) : false)
  const kindOf = (sib: unknown) => (sib as Sib)?.kind

  const requiredForImage: UploadFieldSingleValidation = (value, { siblingData }) =>
    skip(siblingData) || kindOf(siblingData) === 'text' || value ? true : opts.requiredMessage
  const logoForText: UploadFieldSingleValidation = (value, { siblingData }) =>
    skip(siblingData) ||
    kindOf(siblingData) !== 'text' ||
    (siblingData as Sib)?.brand !== 'logo' ||
    value
      ? true
      : 'Upload the logo, or choose Logo text.'
  const headlineForText: TextFieldSingleValidation = (value, { siblingData }) =>
    skip(siblingData) || kindOf(siblingData) !== 'text' || hasContent(value)
      ? true
      : 'A text ad needs a headline.'
  const link: TextFieldSingleValidation = (value, args) =>
    skip(args.siblingData) ? true : linkUrl(value, args)
  const end: DateFieldValidation = (value, args) =>
    skip(args.siblingData) ? true : endAfterStart(value, args)

  const collection = opts.layout === 'collection'
  const side = collection ? { position: 'sidebar' as const } : {}
  // Per locale: the wording always; every other field only in the embedded (homepage)
  // banner, so a country can have a banner of its own. Banners keep their schema.
  const text = localize
  const own = <T extends Field>(f: T): T => (collection ? f : localize(f))

  const sponsor: Field = own({
    name: 'sponsor',
    type: 'relationship',
    relationTo: 'sponsors',
    admin: { condition: used, width: '40%' },
  })
  const dates: Field[] = [
    own({ name: 'startDate', type: 'date', admin: { condition: used, ...side, ...dayOnly } }),
    own({
      name: 'endDate',
      type: 'date',
      validate: end,
      admin: { condition: used, ...side, ...dayOnly },
    }),
  ]

  return [
    collection
      ? {
          type: 'row',
          fields: [
            { name: 'name', type: 'text', required: true, admin: { width: '60%' } },
            sponsor,
          ],
        }
      : sponsor,
    own({
      name: 'kind',
      type: 'radio',
      required: true,
      defaultValue: 'image',
      options: [
        { label: 'Image banner', value: 'image' },
        { label: 'Text ad', value: 'text' },
      ],
      admin: { condition: used, layout: 'horizontal' },
    }),
    // Image banner
    {
      type: 'row',
      admin: { condition: both(isImage) },
      fields: [
        own({
          name: opts.wide,
          type: 'upload',
          relationTo: 'media',
          filterOptions: { mimeType: { contains: 'image' } },
          validate: requiredForImage,
          admin: { condition: both(isImage), width: '50%' },
        }),
        own({
          name: opts.narrow,
          type: 'upload',
          relationTo: 'media',
          filterOptions: { mimeType: { contains: 'image' } },
          admin: { condition: both(isImage), width: '50%' },
        }),
      ],
    },
    // Optional: without it the site uses the image's own alt text, else the sponsor's name.
    text({ name: 'alt', type: 'text', admin: { condition: both(isImage) } }),
    // Text ad (the design's cream card). The brand on its left: logo text or a logo.
    own({
      name: 'brand',
      type: 'radio',
      defaultValue: 'wordmark',
      options: [
        { label: 'Logo text', value: 'wordmark' },
        { label: 'Logo image', value: 'logo' },
      ],
      admin: { condition: both(isText), layout: 'horizontal' },
    }),
    // Shared by both countries in Banners, like the images; per country on the homepage.
    own({
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      filterOptions: { mimeType: { contains: 'image' } },
      validate: logoForText,
      admin: { condition: both((d, s) => isText(d, s) && isLogo(d, s)) },
    }),
    own({
      name: 'logoSize',
      type: 'radio',
      defaultValue: 'medium',
      options: [
        { label: 'Small', value: 'small' },
        { label: 'Medium', value: 'medium' },
        { label: 'Large', value: 'large' },
        { label: 'Image size', value: 'original' },
      ],
      admin: { condition: both((d, s) => isText(d, s) && isLogo(d, s)), layout: 'horizontal' },
    }),
    {
      type: 'row',
      admin: { condition: both(isText) },
      fields: [
        text({
          name: 'wordmark',
          type: 'text',
          maxLength: 14,
          admin: { condition: both((d, s) => isText(d, s) && isWordmark(d, s)), width: '35%' },
        }),
        text({
          name: 'headline',
          type: 'text',
          validate: headlineForText,
          admin: { condition: both(isText), width: '65%' },
        }),
      ],
    },
    text({ name: 'body', type: 'textarea', admin: { condition: both(isText) } }),
    text({
      name: 'buttonLabel',
      type: 'text',
      maxLength: 24,
      admin: { condition: both(isText) },
    }),
    // Link
    {
      type: 'row',
      admin: { condition: used },
      fields: [
        text({
          name: 'linkUrl',
          type: 'text',
          validate: link,
          admin: { condition: used, width: '70%' },
        }),
        own({
          name: 'newTab',
          type: 'checkbox',
          defaultValue: false,
          admin: { condition: used, width: '30%', style: { alignSelf: 'center' } },
        }),
      ],
    },
    own({ name: 'showLabel', type: 'checkbox', defaultValue: true, admin: { condition: used } }),
    ...(collection
      ? ([
          // Sidebar: countries, on/off, schedule, weight
          ...availability(),
          { name: 'active', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
          ...dates,
          {
            name: 'weight',
            type: 'number',
            required: true,
            defaultValue: MIN_WEIGHT,
            min: MIN_WEIGHT,
            max: MAX_WEIGHT,
            validate: wholeWeight,
            admin: { position: 'sidebar', step: 1 },
          },
        ] satisfies Field[])
      : ([{ type: 'row', admin: { condition: used }, fields: dates }] satisfies Field[])),
  ]
}

export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Banner', plural: 'Banners' },
  access: { read: anyone, create: staffOnly, update: staffOnly, delete: staffOnly },
  admin: {
    group: GROUP.marketing,
    useAsTitle: 'name',
    defaultColumns: BANNER_COLUMNS,
  },
  defaultSort: 'name',
  fields: bannerFields({
    wide: 'wideImage',
    narrow: 'sidebarImage',
    requiredMessage: 'Upload the wide image.',
    layout: 'collection',
  }),
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
}
