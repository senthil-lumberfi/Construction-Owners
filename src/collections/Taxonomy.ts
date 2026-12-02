/** Segments, regions (states and provinces) and cities. */
import type { CollectionConfig } from 'payload'

import { CITY_TIP } from '@/data/home'

import {
  GROUP,
  anyone,
  redirectOnSlugChange,
  revalidateAfterChange,
  revalidateAfterDelete,
  slugField,
  staffOnly,
} from './shared'

/** Keys of the ported segment icons (src/components/icons). */
export const SEGMENT_ICONS = [
  'general',
  'electrical',
  'mechanical',
  'concrete',
  'roofing',
  'civil',
  'interiors',
  'fire',
  'finance',
] as const

const contentAccess = {
  read: anyone,
  create: staffOnly,
  update: staffOnly,
  delete: staffOnly,
}

export const Segments: CollectionConfig = {
  slug: 'segments',
  labels: { singular: 'Segment', plural: 'Segments' },
  access: contentAccess,
  defaultSort: 'sortOrder',
  admin: {
    group: GROUP.content,
    useAsTitle: 'label',
    defaultColumns: ['label', 'slug', 'color', 'sortOrder'],
  },
  fields: [
    { name: 'label', type: 'text', required: true },
    slugField('label'),
    { name: 'description', type: 'textarea' },
    {
      type: 'row',
      fields: [
        {
          name: 'color',
          type: 'text',
          required: true,
          admin: { description: 'Hex color, e.g. #1F6FB2' },
          validate: (v: string | null | undefined) =>
            /^#[0-9a-f]{6}$/i.test(v ?? '') || 'Use a 6-digit hex color like #1F6FB2',
        },
        {
          name: 'icon',
          type: 'select',
          required: true,
          defaultValue: 'general',
          options: SEGMENT_ICONS.map((v) => ({ label: v[0].toUpperCase() + v.slice(1), value: v })),
        },
        { name: 'sortOrder', type: 'number', defaultValue: 0 },
      ],
    },
    {
      name: 'lightBackground',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description: 'Use dark text on this color (light colors such as electrical yellow).',
      },
    },
  ],
  hooks: {
    afterChange: [revalidateAfterChange, redirectOnSlugChange((s) => `/segments/${s}`)],
    afterDelete: [revalidateAfterDelete],
  },
}

export const Regions: CollectionConfig = {
  slug: 'regions',
  labels: { singular: 'State or province', plural: 'States and provinces' },
  access: contentAccess,
  defaultSort: 'name',
  admin: {
    group: GROUP.content,
    useAsTitle: 'name',
    defaultColumns: ['name', 'code', 'country', 'slug'],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'code', type: 'text', required: true, admin: { description: 'e.g. NV, ON' } },
        {
          name: 'country',
          type: 'select',
          required: true,
          defaultValue: 'US',
          options: [
            { label: 'United States', value: 'US' },
            { label: 'Canada', value: 'CA' },
          ],
        },
      ],
    },
    slugField('name'),
  ],
  indexes: [{ fields: ['country', 'code'], unique: true }],
  hooks: {
    afterChange: [revalidateAfterChange, redirectOnSlugChange((s) => `/states/${s}`)],
    afterDelete: [revalidateAfterDelete],
  },
}

export const Cities: CollectionConfig = {
  slug: 'cities',
  labels: { singular: 'City', plural: 'Cities' },
  access: contentAccess,
  defaultSort: 'name',
  admin: {
    group: GROUP.content,
    useAsTitle: 'name',
    defaultColumns: ['name', 'region', 'slug'],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField('name'),
    { name: 'region', type: 'relationship', relationTo: 'regions', required: true },
    {
      name: 'tip',
      type: 'textarea',
      defaultValue: CITY_TIP,
      admin: { description: 'Travel tip shown on the city page. Leave empty to hide it.' },
    },
  ],
  hooks: {
    afterChange: [revalidateAfterChange, redirectOnSlugChange((s) => `/cities/${s}`)],
    afterDelete: [revalidateAfterDelete],
  },
}
