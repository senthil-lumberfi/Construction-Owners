/** Events (drafts enabled) with the media partner hub tab (spec §5). */
import type { CollectionConfig, Condition } from 'payload'

import {
  cleanRedirectsOnDelete,
  GROUP,
  isAdmin,
  publishedOrStaff,
  redirectOnSlugChange,
  rememberSlugsOnDelete,
  revalidateAfterChange,
  revalidateAfterDelete,
  slugField,
  staffOnly,
} from './shared'
import { prepareEventDelete } from './eventDeleteHooks'
import { duplicateAsCanada } from './eventDuplicateCanada'
import { availability, localize, showOnGroup, showOnSection } from './localize'
import { captureBeforePublish, notifyOnChange } from './eventUpdateHooks'
import { validateVideoUrl } from '@/lib/video'

const isPartner: Condition = (data) => data?.partnerType === 'partner'

const dateField = (name: string, label: string) =>
  ({
    name,
    label,
    type: 'date',
    required: true,
    admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMM d, yyyy' } },
  }) as const

export const Events: CollectionConfig = {
  slug: 'events',
  labels: { singular: 'Event', plural: 'Events' },
  versions: { drafts: true, maxPerDoc: 25 },
  access: {
    read: publishedOrStaff,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
    readVersions: staffOnly,
  },
  defaultSort: 'startDate',
  admin: {
    group: GROUP.content,
    useAsTitle: 'name',
    defaultColumns: [
      'name',
      'startDate',
      'city',
      'segment',
      'availableIn',
      'partnerType',
      'featured',
      '_status',
    ],
    listSearchableFields: ['name', 'slug', 'organizer'],
    preview: (doc) => (doc?.slug ? `/events/${doc.slug}` : null),
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Details',
          fields: [
            localize({ name: 'name', type: 'text', required: true }),
            {
              type: 'row',
              fields: [
                dateField('startDate', 'Start date'),
                dateField('endDate', 'End date'),
                {
                  name: 'status',
                  type: 'select',
                  // Avoid clashing with the drafts `_status` enum.
                  enumName: 'enum_events_event_status',
                  required: true,
                  defaultValue: 'scheduled',
                  options: [
                    { label: 'Scheduled', value: 'scheduled' },
                    { label: 'Cancelled', value: 'cancelled' },
                  ],
                },
              ],
            },
            {
              name: 'datesConfirmed',
              type: 'checkbox',
              defaultValue: true,
            },
            {
              type: 'row',
              fields: [
                { name: 'city', type: 'relationship', relationTo: 'cities', required: true },
                { name: 'region', type: 'relationship', relationTo: 'regions', required: true },
              ],
            },
            {
              name: 'venue',
              type: 'text',
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'segment',
                  type: 'relationship',
                  relationTo: 'segments',
                  required: true,
                },
                localize({ name: 'tradeFocus', type: 'text', required: true }),
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'format', type: 'text', required: true },
                localize({
                  name: 'audience',
                  type: 'text',
                  required: true,
                }),
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'exhibitFloor', type: 'text', required: true },
                {
                  name: 'laborModel',
                  type: 'text',
                  required: true,
                },
              ],
            },
            {
              type: 'row',
              fields: [
                localize({ name: 'organizer', type: 'text', required: true }),
                localize({ name: 'expectedAttendance', type: 'text' }),
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'websiteUrl', label: 'Official website', type: 'text' },
                {
                  name: 'coverageUrl',
                  label: 'Construction Owners coverage URL',
                  type: 'text',
                },
              ],
            },
            localize({ name: 'about', type: 'textarea', required: true }),
            { name: 'image', type: 'upload', relationTo: 'media' },
            {
              // Replaces the auto-generated planning guide PDF when set.
              name: 'guidePdf',
              type: 'upload',
              relationTo: 'media',
              filterOptions: { mimeType: { equals: 'application/pdf' } },
            },
          ],
        },
        {
          label: 'Media hub',
          admin: { condition: isPartner },
          fields: [
            localize({ name: 'hubBlurb', label: 'Intro', type: 'textarea' }),
            {
              name: 'news',
              label: 'News and updates',
              type: 'array',
              admin: { initCollapsed: true },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'date',
                      type: 'text',
                      required: true,
                    },
                    localize({ name: 'tag', type: 'text', required: true }),
                  ],
                },
                localize({ name: 'title', type: 'text', required: true }),
                localize({ name: 'excerpt', type: 'textarea', required: true }),
                { name: 'url', type: 'text' },
              ],
            },
            {
              name: 'videos',
              label: 'From the floor (videos)',
              type: 'array',
              admin: { initCollapsed: true },
              fields: [
                localize({ name: 'title', type: 'text', required: true }),
                {
                  type: 'row',
                  fields: [
                    localize({ name: 'who', type: 'text', required: true }),
                    { name: 'duration', type: 'text', required: true },
                  ],
                },
                {
                  name: 'embedUrl',
                  type: 'text',
                  validate: validateVideoUrl,
                },
                { name: 'thumbnail', type: 'upload', relationTo: 'media' },
              ],
            },
            // "Bulk add photos": uploads many photos and appends them as gallery rows.
            {
              name: 'galleryBulkAdd',
              type: 'ui',
              admin: {
                components: { Field: '/components/admin/GalleryBulkAdd#GalleryBulkAdd' },
              },
            },
            {
              name: 'gallery',
              label: 'Photo gallery',
              type: 'array',
              admin: { initCollapsed: true },
              fields: [
                localize({ name: 'caption', type: 'text' }),
                { name: 'image', type: 'upload', relationTo: 'media' },
                // Puts the photo in a large (2×2) slot; see src/lib/gallery-layout.ts.
                { name: 'highlight', type: 'checkbox', defaultValue: false },
              ],
            },
          ],
        },
        {
          label: 'Sections by country',
          fields: [
            showOnGroup([
              showOnSection('hubTiles', 'Media hub tiles', { condition: isPartner }),
              showOnSection('news', 'News and updates', { condition: isPartner }),
              showOnSection('videos', 'From the floor (videos)', { condition: isPartner }),
              showOnSection('gallery', 'Photo gallery', { condition: isPartner }),
              showOnSection('banner', 'Sponsored banner'),
              showOnSection('related', 'Related events'),
            ]),
          ],
        },
      ],
    },
    ...availability([
      { path: 'segment', collection: 'segments', label: 'segment', titleField: 'label' },
      { path: 'city', collection: 'cities', label: 'city', titleField: 'name' },
      { path: 'region', collection: 'regions', label: 'state or province', titleField: 'name' },
    ]),
    slugField('name'),
    // "Duplicate as Canada event" (saved events available in the US).
    {
      name: 'duplicateAsCanada',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '/components/admin/DuplicateAsCanada#DuplicateAsCanada' },
      },
    },
    {
      name: 'partnerType',
      label: 'Media partner type',
      type: 'select',
      required: true,
      defaultValue: 'none',
      options: [
        { label: 'None', value: 'none' },
        { label: 'Media partner', value: 'partner' },
        { label: 'Coverage', value: 'coverage' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'featuredOrder',
      type: 'number',
      admin: { position: 'sidebar', condition: (data) => Boolean(data?.featured) },
    },
    {
      name: 'notifyAttendees',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        position: 'sidebar',
      },
    },
    {
      // Only read when the event is deleted (see eventDeleteHooks).
      name: 'deleteAttendeeData',
      type: 'checkbox',
      defaultValue: false,
      access: { update: ({ req }) => isAdmin(req.user as { role?: string }) },
      admin: {
        position: 'sidebar',
        condition: (_data, _sibling, { user, operation }) =>
          operation === 'update' && isAdmin(user as { role?: string }),
      },
    },
  ],
  endpoints: [duplicateAsCanada],
  hooks: {
    beforeChange: [captureBeforePublish],
    afterChange: [revalidateAfterChange, redirectOnSlugChange('events'), notifyOnChange],
    beforeDelete: [prepareEventDelete, rememberSlugsOnDelete],
    afterDelete: [revalidateAfterDelete, cleanRedirectsOnDelete('events')],
  },
}
