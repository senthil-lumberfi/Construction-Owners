/**
 * Sponsor / ad banners (Marketing → Banners). Every live banner rotates through every
 * banner spot on the site except the homepage's (Homepage → Home banners, which uses
 * these only as a fallback): the browser picks one per spot on each page load,
 * weighted (src/lib/banners.ts, src/components/banners). Labels and help text live in
 * src/admin-help.ts.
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

type Sib = { kind?: 'image' | 'text' } & Record<string, unknown>
const isImage = (_: unknown, sib: Sib) => (sib?.kind ?? 'image') === 'image'
const isText = (_: unknown, sib: Sib) => sib?.kind === 'text'

const requiredForImage =
  (message: string): UploadFieldSingleValidation =>
  (value, { siblingData }) =>
    (siblingData as Sib)?.kind === 'text' || value ? true : message

const altForImage: TextFieldSingleValidation = (value, { siblingData }) =>
  (siblingData as Sib)?.kind === 'text' || hasContent(value)
    ? true
    : 'Describe the image for screen readers, e.g. “Lumber: payroll built for construction”.'

const headlineForText: TextFieldSingleValidation = (value, { siblingData }) =>
  (siblingData as Sib)?.kind !== 'text' || hasContent(value) ? true : 'A text ad needs a headline.'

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

/** The admin list columns of both banner collections. */
export const BANNER_COLUMNS = [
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
 * The fields of a banner, shared by Banners (site-wide) and Home banners (homepage):
 * same layout, checks, defaults, Canada wording and "Available in". Only the two image
 * fields are named per collection.
 */
export function bannerFields(images: {
  /** The full-width image (required for image banners). */
  wide: string
  /** The optional image for narrow spots (sidebar, phones). */
  narrow: string
  requiredMessage: string
}): Field[] {
  return [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, admin: { width: '60%' } },
        { name: 'sponsor', type: 'relationship', relationTo: 'sponsors', admin: { width: '40%' } },
      ],
    },
    {
      name: 'kind',
      type: 'radio',
      required: true,
      defaultValue: 'image',
      options: [
        { label: 'Image banner', value: 'image' },
        { label: 'Text ad', value: 'text' },
      ],
      admin: { layout: 'horizontal' },
    },
    // Image banner
    {
      type: 'row',
      admin: { condition: isImage },
      fields: [
        {
          name: images.wide,
          type: 'upload',
          relationTo: 'media',
          filterOptions: { mimeType: { contains: 'image' } },
          validate: requiredForImage(images.requiredMessage),
          admin: { condition: isImage, width: '50%' },
        },
        {
          name: images.narrow,
          type: 'upload',
          relationTo: 'media',
          filterOptions: { mimeType: { contains: 'image' } },
          admin: { condition: isImage, width: '50%' },
        },
      ],
    },
    localize({ name: 'alt', type: 'text', validate: altForImage, admin: { condition: isImage } }),
    // Text ad (the design's cream card)
    {
      type: 'row',
      admin: { condition: isText },
      fields: [
        localize({
          name: 'wordmark',
          type: 'text',
          maxLength: 14,
          admin: { condition: isText, width: '35%' },
        }),
        localize({
          name: 'headline',
          type: 'text',
          validate: headlineForText,
          admin: { condition: isText, width: '65%' },
        }),
      ],
    },
    localize({ name: 'body', type: 'textarea', admin: { condition: isText } }),
    localize({ name: 'buttonLabel', type: 'text', maxLength: 24, admin: { condition: isText } }),
    // Link
    {
      type: 'row',
      fields: [
        localize({ name: 'linkUrl', type: 'text', validate: linkUrl, admin: { width: '70%' } }),
        {
          name: 'newTab',
          type: 'checkbox',
          defaultValue: false,
          admin: { width: '30%', style: { alignSelf: 'center' } },
        },
      ],
    },
    { name: 'showLabel', type: 'checkbox', defaultValue: true },
    // Sidebar: countries, on/off, schedule, weight
    ...availability(),
    { name: 'active', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    {
      name: 'startDate',
      type: 'date',
      admin: { position: 'sidebar', ...dayOnly },
    },
    {
      name: 'endDate',
      type: 'date',
      validate: endAfterStart,
      admin: { position: 'sidebar', ...dayOnly },
    },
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
  }),
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
}
