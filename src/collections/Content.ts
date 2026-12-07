/** Guides, sponsors, static-page SEO, media and admin users. */
import type {
  CollectionBeforeChangeHook,
  CollectionConfig,
  TextFieldSingleValidation,
} from 'payload'

import { hasContent } from '@/lib/hasContent'
import { DEFAULT_LOCALE } from '@/lib/locales'

import {
  GROUP,
  adminOnly,
  anyone,
  cleanRedirectsOnDelete,
  isAdmin,
  redirectOnSlugChange,
  rememberSlugsOnDelete,
  revalidateAfterChange,
  revalidateAfterDelete,
  slugField,
  staffOnly,
} from './shared'
import { availability, localize } from './localize'

const contentAccess = {
  read: anyone,
  create: staffOnly,
  update: staffOnly,
  delete: staffOnly,
}

/** Only one guide may be the homepage Top 10: setting it clears the flag elsewhere. */
const singleTop10: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  if (data?.isHomepageTop10 && !originalDoc?.isHomepageTop10) {
    await req.payload.update({
      collection: 'guides',
      where: {
        and: [
          { isHomepageTop10: { equals: true } },
          ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : []),
        ],
      },
      data: { isHomepageTop10: false },
      req,
      context: { skipRevalidate: true },
    })
  }
  return data
}

export const Guides: CollectionConfig = {
  slug: 'guides',
  labels: { singular: 'Guide', plural: 'Guides' },
  access: contentAccess,
  defaultSort: 'sortOrder',
  admin: {
    group: GROUP.content,
    useAsTitle: 'title',
    defaultColumns: [
      'title',
      'slug',
      'availableIn',
      'ranked',
      'showInFooter',
      'isHomepageTop10',
      'sortOrder',
    ],
    preview: (doc) => (doc?.slug ? `/guides/${doc.slug}` : null),
  },
  fields: [
    localize({ name: 'title', type: 'text', required: true }),
    {
      type: 'row',
      fields: [
        localize({
          name: 'linkLabel',
          type: 'text',
          required: true,
        }),
        localize({
          name: 'tag',
          type: 'text',
          required: true,
        }),
      ],
    },
    localize({ name: 'intro', type: 'textarea', required: true }),
    {
      name: 'filter',
      label: 'Which events',
      type: 'group',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'segments', type: 'relationship', relationTo: 'segments', hasMany: true },
            {
              name: 'countries',
              type: 'select',
              hasMany: true,
              options: [
                { label: 'United States', value: 'US' },
                { label: 'Canada', value: 'CA' },
              ],
            },
          ],
        },
        {
          name: 'regions',
          label: 'States and provinces',
          type: 'relationship',
          relationTo: 'regions',
          hasMany: true,
        },
        {
          type: 'row',
          fields: [
            {
              name: 'labor',
              label: 'Labor model',
              type: 'select',
              required: true,
              defaultValue: 'any',
              options: [
                { label: 'Any', value: 'any' },
                { label: 'Union (not merit shop)', value: 'union' },
                { label: 'Merit shop', value: 'merit-shop' },
              ],
            },
            {
              name: 'formatContains',
              label: 'Format contains',
              type: 'text',
            },
          ],
        },
        {
          name: 'largeExpoOnly',
          label: 'Large exhibit floors only',
          type: 'checkbox',
          defaultValue: false,
        },
      ],
    },
    {
      name: 'pinned',
      label: 'Pinned events',
      type: 'array',
      fields: [
        {
          name: 'event',
          type: 'relationship',
          relationTo: 'events',
          required: true,
          filterOptions: { _status: { equals: 'published' } },
        },
        localize({
          name: 'why',
          label: 'Why it made the list',
          type: 'textarea',
        }),
      ],
    },
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'showInFooter', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    { name: 'ranked', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    {
      name: 'isHomepageTop10',
      label: 'Homepage Top 10',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    ...availability([
      { path: 'pinned.*.event', collection: 'events', label: 'pinned event', titleField: 'name' },
      { path: 'filter.segments', collection: 'segments', label: 'segment', titleField: 'label' },
      {
        path: 'filter.regions',
        collection: 'regions',
        label: 'state or province',
        titleField: 'name',
      },
    ]),
    slugField('title'),
  ],
  hooks: {
    beforeChange: [singleTop10],
    afterChange: [revalidateAfterChange, redirectOnSlugChange('guides')],
    beforeDelete: [rememberSlugsOnDelete],
    afterDelete: [revalidateAfterDelete, cleanRedirectsOnDelete('guides')],
  },
}

/** Sponsor companies; Marketing → Banners link to them. */
export const Sponsors: CollectionConfig = {
  slug: 'sponsors',
  labels: { singular: 'Sponsor', plural: 'Sponsors' },
  access: contentAccess,
  admin: {
    group: GROUP.marketing,
    useAsTitle: 'name',
    defaultColumns: ['name', 'url'],
  },
  fields: [
    {
      type: 'row',
      fields: [
        localize({ name: 'name', type: 'text', required: true }),
        { name: 'url', type: 'text' },
      ],
    },
    // Read-only list of the banners that point at this sponsor (no database column).
    {
      name: 'banners',
      type: 'join',
      collection: 'banners',
      on: 'sponsor',
      defaultSort: 'name',
      admin: {
        allowCreate: false,
        defaultColumns: ['name', 'kind', 'active', 'weight', 'startDate', 'endDate'],
      },
    },
  ],
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
}

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page SEO', plural: 'Page SEO' },
  access: contentAccess,
  admin: {
    group: GROUP.settings,
    useAsTitle: 'title',
    defaultColumns: ['route', 'title', 'availableIn'],
  },
  fields: [
    {
      name: 'route',
      type: 'select',
      required: true,
      unique: true,
      options: ['/', '/events', '/calendar', '/my-events'].map((v) => ({ label: v, value: v })),
    },
    localize({ name: 'title', type: 'text', required: true }),
    ...availability(),
  ],
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
}

const WEBP = { format: 'webp', options: { quality: 80 } } as const

/**
 * Alt text is per locale. The US text is required; another locale may stay empty
 * (it shows the US text) unless the file is first uploaded in that locale.
 */
const mediaAlt: TextFieldSingleValidation = (value, { req, operation }) =>
  hasContent(value) ||
  (operation === 'update' && Boolean(req.locale) && req.locale !== DEFAULT_LOCALE)
    ? true
    : 'This field is required.'

export const Media: CollectionConfig = {
  slug: 'media',
  access: contentAccess,
  admin: { group: GROUP.content },
  fields: [
    { name: 'alt', type: 'text', localized: true, validate: mediaAlt },
    // Warns (doesn't block) when an image is under 1200 px wide.
    {
      name: 'sizeWarning',
      type: 'ui',
      admin: { components: { Field: '/components/admin/ImageSizeWarning#ImageSizeWarning' } },
    },
  ],
  upload: {
    mimeTypes: ['image/*', 'video/mp4', 'application/pdf'],
    // Editors set the focal point; tiles crop around it (object-position).
    focalPoint: true,
    crop: true,
    // Width-only, so nothing is cropped here. Skipped when the original is smaller;
    // the site then uses the original (see src/lib/media.ts).
    imageSizes: [
      { name: 'thumb', width: 400, formatOptions: WEBP },
      { name: 'card', width: 800, formatOptions: WEBP },
      { name: 'large', width: 1600, formatOptions: WEBP },
    ],
  },
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Admin user', plural: 'Admin users' },
  auth: true,
  admin: {
    group: GROUP.settings,
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'role'],
  },
  access: {
    // Editors see and edit their own account; admins manage everyone.
    read: ({ req }) =>
      isAdmin(req.user) ? true : req.user ? { id: { equals: req.user.id } } : false,
    update: ({ req }) =>
      isAdmin(req.user) ? true : req.user ? { id: { equals: req.user.id } } : false,
    create: adminOnly,
    delete: adminOnly,
  },
  fields: [
    // Declared only so the admin help can label Payload's built-in auth email field.
    { name: 'email', type: 'email', required: true, unique: true },
    { name: 'name', type: 'text' },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Editor', value: 'editor' },
      ],
      access: {
        // Only admins can change roles (also stops editors promoting themselves).
        update: ({ req }) => isAdmin(req.user),
        // The very first user (create-first-user screen) may set it too.
        create: async ({ req }) =>
          isAdmin(req.user) || (await req.payload.count({ collection: 'users' })).totalDocs === 0,
      },
    },
  ],
  hooks: {
    beforeChange: [
      // The first user (created on the /admin "create first user" screen) is an admin.
      async ({ data, operation, req }) => {
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({ collection: 'users', req })
          if (totalDocs === 0) return { ...data, role: 'admin' }
        }
        return data
      },
    ],
  },
}
