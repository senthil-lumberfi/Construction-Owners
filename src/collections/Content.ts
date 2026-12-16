/** Guides, content pages, sponsors, static-page SEO, media and admin users. */
import { LinkFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import type { CollectionBeforeChangeHook, CollectionConfig, Field, TextField } from 'payload'

import { DEFAULT_LOCALE, isLocale } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { validatePageSlug } from '@/lib/site-pages'

import {
  GROUP,
  adminOnly,
  anyone,
  cleanRedirectsOnDelete,
  isAdmin,
  publishedOrStaff,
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
    defaultColumns: ['title', 'slug', 'availableIn', 'ranked', 'isHomepageTop10', 'sortOrder'],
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
    { name: 'ranked', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    {
      name: 'isHomepageTop10',
      label: 'Homepage Top 10',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    ...availability(),
    slugField('title'),
  ],
  hooks: {
    beforeChange: [singleTop10],
    afterChange: [revalidateAfterChange, redirectOnSlugChange('guides')],
    beforeDelete: [rememberSlugsOnDelete],
    afterDelete: [revalidateAfterDelete, cleanRedirectsOnDelete('guides')],
  },
}

/** Sponsor companies; Marketing → Banners and the homepage banner link to them. */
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

type AnyValidate = (value: unknown, opts: unknown) => true | string | Promise<true | string>

/** The page's slug: as everywhere, plus a refusal of words other routes already use. */
function pageSlugField(): Field {
  const base = slugField('title') as TextField
  const own = base.validate as AnyValidate | undefined
  return {
    ...base,
    validate: (async (value: unknown, opts: unknown) => {
      const first = own ? await own(value, opts) : true
      return first === true ? validatePageSlug(value) : first
    }) as never,
  } as Field
}

/**
 * Content pages with a rich-text body (the privacy policy, later others) at /<slug>
 * and /ca/<slug>. Drafts: a page shows on the site once published. Canada inherits
 * the US title and text until they're edited for Canada (locale switcher).
 */
export const SitePages: CollectionConfig = {
  slug: 'site-pages',
  labels: { singular: 'Page', plural: 'Pages' },
  versions: { drafts: true, maxPerDoc: 25 },
  access: {
    read: publishedOrStaff,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
    readVersions: staffOnly,
  },
  admin: {
    group: GROUP.content,
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'availableIn', '_status', 'updatedAt'],
    preview: (doc, { locale }) =>
      typeof doc?.slug === 'string' && doc.slug
        ? routesFor(isLocale(locale) ? locale : DEFAULT_LOCALE).page(doc.slug)
        : null,
  },
  fields: [
    localize({ name: 'title', type: 'text', required: true }),
    localize({
      name: 'body',
      type: 'richText',
      // Text only: headings, paragraphs, lists, quotes and links to web addresses
      // (no uploads or links to documents, which the page doesn't draw).
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => [
          ...defaultFeatures.filter((f) => !['upload', 'relationship', 'link'].includes(f.key)),
          LinkFeature({ enabledCollections: [] }),
        ],
      }),
    }),
    ...availability(),
    pageSlugField(),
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

export const Media: CollectionConfig = {
  slug: 'media',
  access: contentAccess,
  admin: { group: GROUP.content },
  fields: [
    // Optional in every locale (an empty Canada alt shows the US one); the site falls
    // back to the event, page or sponsor name (src/lib/cms.ts, src/lib/seo.ts).
    { name: 'alt', type: 'text', localized: true },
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
