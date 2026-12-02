/** Guides, sponsors, static-page SEO, media and admin users. */
import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'

import {
  GROUP,
  adminOnly,
  anyone,
  isAdmin,
  redirectOnSlugChange,
  revalidateAfterChange,
  revalidateAfterDelete,
  slugField,
  staffOnly,
} from './shared'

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
    defaultColumns: ['title', 'slug', 'showInFooter', 'isHomepageTop10', 'sortOrder'],
    preview: (doc) => (doc?.slug ? `/guides/${doc.slug}` : null),
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        {
          name: 'linkLabel',
          type: 'text',
          required: true,
          admin: { description: 'Footer link text' },
        },
        {
          name: 'tag',
          type: 'text',
          required: true,
          admin: { description: 'Chip text on event pages (“Featured in”)' },
        },
      ],
    },
    { name: 'intro', type: 'textarea', required: true },
    {
      name: 'filter',
      label: 'Which events',
      type: 'group',
      admin: {
        description:
          'The guide lists every published event matching all of these rules, by date. Pinned events below override the rules.',
      },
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
              admin: { description: 'e.g. “trade show”' },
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
      admin: {
        description:
          'Optional. When set, the guide lists exactly these events in this order (drafts and removed events are skipped).',
      },
      fields: [
        {
          name: 'event',
          type: 'relationship',
          relationTo: 'events',
          required: true,
          filterOptions: { _status: { equals: 'published' } },
        },
        {
          name: 'why',
          label: 'Why it made the list',
          type: 'textarea',
          admin: { description: 'Shown under the event. Empty uses the audience.' },
        },
      ],
    },
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'showInFooter', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    {
      name: 'isHomepageTop10',
      label: 'Homepage Top 10',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Only one guide can have this.' },
    },
    slugField('title'),
  ],
  hooks: {
    beforeChange: [singleTop10],
    afterChange: [revalidateAfterChange, redirectOnSlugChange((s) => `/guides/${s}`)],
    afterDelete: [revalidateAfterDelete],
  },
}

export const Sponsors: CollectionConfig = {
  slug: 'sponsors',
  labels: { singular: 'Sponsor', plural: 'Sponsors' },
  access: contentAccess,
  admin: {
    group: GROUP.homepage,
    useAsTitle: 'name',
    defaultColumns: ['name', 'placements', 'active', 'startDate', 'endDate'],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'wordmark', type: 'text', required: true, admin: { description: 'e.g. Lumber' } },
      ],
    },
    { name: 'headline', type: 'text', required: true },
    { name: 'body', type: 'textarea', required: true },
    {
      type: 'row',
      fields: [
        { name: 'ctaLabel', label: 'Button label', type: 'text', required: true },
        {
          name: 'url',
          type: 'text',
          required: true,
          admin: { description: 'Full URL including tracking parameters' },
        },
      ],
    },
    {
      name: 'placements',
      type: 'select',
      hasMany: true,
      required: true,
      options: [
        { label: 'Home', value: 'home' },
        { label: 'Listing pages', value: 'listing' },
        { label: 'Event sidebar', value: 'event-sidebar' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'startDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
        { name: 'endDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
      ],
    },
    { name: 'active', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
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
    defaultColumns: ['route', 'title'],
    description: 'Titles and SEO for the static pages.',
  },
  fields: [
    {
      name: 'route',
      type: 'select',
      required: true,
      unique: true,
      options: ['/', '/events', '/calendar', '/my-events'].map((v) => ({ label: v, value: v })),
    },
    { name: 'title', type: 'text', required: true },
  ],
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
}

export const Media: CollectionConfig = {
  slug: 'media',
  access: contentAccess,
  admin: { group: GROUP.content },
  fields: [{ name: 'alt', type: 'text', required: true }],
  upload: {
    mimeTypes: ['image/*', 'video/mp4'],
    imageSizes: [{ name: 'card', width: 800 }],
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
