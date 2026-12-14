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
import { DEFAULT_GUIDE_LABEL, validateGuideUrl } from '@/lib/event-guide'
import { validateVideoUrl } from '@/lib/video'

const isPartner: Condition = (data) => data?.partnerType === 'partner'
/** The timing note is only used while the event has no dates. */
const isUndated: Condition = (data) => !data?.startDate && !data?.endDate

type DateSiblings = { startDate?: string | null; endDate?: string | null }

/** Dates are optional, but come as a pair: both empty (dates to be announced) or both set. */
const validateDates = (value: unknown, { siblingData }: { siblingData: DateSiblings }) => {
  const { startDate, endDate } = siblingData ?? {}
  if (!startDate !== !endDate) {
    return value ? true : 'Set both dates, or leave both empty while the dates are to be announced.'
  }
  if (startDate && endDate && endDate.slice(0, 10) < startDate.slice(0, 10)) {
    return value === endDate ? 'The end date can’t be before the start date.' : true
  }
  return true
}

const dateField = (name: string, label: string) =>
  ({
    name,
    label,
    type: 'date',
    validate: validateDates,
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
      'segments',
      'availableIn',
      'partnerType',
      'featured',
      '_status',
    ],
    listSearchableFields: ['name', 'slug', 'organizer'],
    components: {
      beforeListTable: ['/components/admin/EventsDateFilter#EventsDateFilter'],
    },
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
            localize({ name: 'timingNote', type: 'text', admin: { condition: isUndated } }),
            {
              name: 'datesConfirmed',
              type: 'checkbox',
              defaultValue: true,
            },
            {
              type: 'row',
              fields: [
                { name: 'city', type: 'relationship', relationTo: 'cities' },
                { name: 'region', type: 'relationship', relationTo: 'regions' },
              ],
            },
            {
              name: 'venue',
              type: 'text',
            },
            {
              // Ordered: the first is the main segment (colour, icon, tag).
              name: 'segments',
              type: 'relationship',
              relationTo: 'segments',
              hasMany: true,
              required: true,
            },
            {
              type: 'row',
              fields: [
                { name: 'eventType', type: 'relationship', relationTo: 'event-types' },
                localize({ name: 'tradeFocus', type: 'text' }),
              ],
            },
            localize({ name: 'audience', type: 'textarea' }),
            {
              type: 'row',
              fields: [
                { name: 'exhibitFloor', type: 'text' },
                { name: 'laborModel', type: 'text' },
              ],
            },
            {
              type: 'row',
              fields: [
                localize({ name: 'organizer', type: 'text' }),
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
            localize({ name: 'about', type: 'textarea' }),
            { name: 'image', type: 'upload', relationTo: 'media' },
            {
              // The event page's guide button (src/lib/event-guide.ts): the file wins
              // over the link; neither hides the button. Per country (Canada inherits).
              name: 'eventGuide',
              label: 'Event guide',
              type: 'group',
              fields: [
                localize({
                  name: 'file',
                  label: 'Guide file',
                  type: 'upload',
                  relationTo: 'media',
                  filterOptions: { mimeType: { equals: 'application/pdf' } },
                }),
                {
                  type: 'row',
                  fields: [
                    localize({
                      name: 'url',
                      label: 'Guide link',
                      type: 'text',
                      validate: validateGuideUrl,
                      admin: { width: '60%' },
                    }),
                    localize({
                      name: 'buttonLabel',
                      label: 'Button label',
                      type: 'text',
                      admin: { width: '40%', placeholder: DEFAULT_GUIDE_LABEL },
                    }),
                  ],
                },
              ],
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
    ...availability(),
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
    // Under it, until it's "Media partner": where the hidden Media hub tab comes from.
    {
      name: 'partnerHubNote',
      type: 'ui',
      admin: {
        position: 'sidebar',
        condition: (data) => data?.partnerType !== 'partner',
        components: { Field: '/components/admin/PartnerHubNote#PartnerHubNote' },
      },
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
