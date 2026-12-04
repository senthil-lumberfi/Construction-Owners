/**
 * Sponsor / ad banners with per-page targeting (Marketing → Banners). Each page
 * template has <BannerSlot> spots; src/lib/banners.ts picks what goes in each.
 * Labels and help text live in src/admin-help.ts.
 */
import type {
  CollectionConfig,
  DateFieldValidation,
  SelectFieldManyValidation,
  TextFieldSingleValidation,
  UploadFieldSingleValidation,
} from 'payload'

import { BANNER_PAGES, BANNER_POSITIONS } from '@/lib/banners'
import { hasContent } from '@/lib/hasContent'
import { GROUP, anyone, revalidateAfterChange, revalidateAfterDelete, staffOnly } from './shared'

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

const TARGET_FIELDS = ['onlyEvents', 'onlySegments', 'onlyStates', 'onlyCities', 'onlyGuides']
const somewhere: SelectFieldManyValidation = (value, { siblingData }) => {
  const sib = (siblingData ?? {}) as Record<string, unknown>
  const items = TARGET_FIELDS.some((k) => Array.isArray(sib[k]) && (sib[k] as unknown[]).length)
  return (value?.length ?? 0) > 0 || items
    ? true
    : 'Pick at least one page type, or specific pages below.'
}

const endAfterStart: DateFieldValidation = (value, { siblingData }) => {
  const start = (siblingData as { startDate?: string | null })?.startDate
  if (!value || !start) return true
  return String(value).slice(0, 10) >= String(start).slice(0, 10)
    ? true
    : 'The end date is before the start date.'
}

const dayOnly = { date: { pickerAppearance: 'dayOnly' as const } }

export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Banner', plural: 'Banners' },
  access: { read: anyone, create: staffOnly, update: staffOnly, delete: staffOnly },
  admin: {
    group: GROUP.marketing,
    useAsTitle: 'name',
    defaultColumns: ['name', 'active', 'pageTypes', 'position', 'startDate', 'endDate', 'priority'],
  },
  defaultSort: '-priority',
  fields: [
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
          name: 'desktopImage',
          type: 'upload',
          relationTo: 'media',
          filterOptions: { mimeType: { contains: 'image' } },
          validate: requiredForImage('Upload the desktop image.'),
          admin: { condition: isImage, width: '50%' },
        },
        {
          name: 'mobileImage',
          type: 'upload',
          relationTo: 'media',
          filterOptions: { mimeType: { contains: 'image' } },
          admin: { condition: isImage, width: '50%' },
        },
      ],
    },
    { name: 'alt', type: 'text', validate: altForImage, admin: { condition: isImage } },
    // Text ad (the design's cream card)
    {
      type: 'row',
      admin: { condition: isText },
      fields: [
        { name: 'wordmark', type: 'text', admin: { condition: isText, width: '35%' } },
        {
          name: 'headline',
          type: 'text',
          validate: headlineForText,
          admin: { condition: isText, width: '65%' },
        },
      ],
    },
    { name: 'body', type: 'textarea', admin: { condition: isText } },
    { name: 'buttonLabel', type: 'text', admin: { condition: isText } },
    // Link
    {
      type: 'row',
      fields: [
        { name: 'linkUrl', type: 'text', validate: linkUrl, admin: { width: '70%' } },
        {
          name: 'newTab',
          type: 'checkbox',
          defaultValue: false,
          admin: { width: '30%', style: { alignSelf: 'center' } },
        },
      ],
    },
    { name: 'showLabel', type: 'checkbox', defaultValue: true },
    // Placement
    {
      type: 'collapsible',
      label: 'Placement',
      fields: [
        {
          name: 'pageTypes',
          type: 'select',
          hasMany: true,
          options: BANNER_PAGES,
          validate: somewhere,
        },
        {
          name: 'position',
          type: 'select',
          required: true,
          defaultValue: 'default',
          options: BANNER_POSITIONS,
        },
        {
          type: 'row',
          fields: [
            { name: 'onlyEvents', type: 'relationship', relationTo: 'events', hasMany: true },
            { name: 'onlySegments', type: 'relationship', relationTo: 'segments', hasMany: true },
            { name: 'onlyStates', type: 'relationship', relationTo: 'regions', hasMany: true },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'onlyCities', type: 'relationship', relationTo: 'cities', hasMany: true },
            { name: 'onlyGuides', type: 'relationship', relationTo: 'guides', hasMany: true },
          ],
        },
      ],
    },
    // Sidebar: on/off, schedule, priority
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
      name: 'priority',
      type: 'number',
      required: true,
      defaultValue: 0,
      admin: { position: 'sidebar', step: 1 },
    },
  ],
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
}
