/** Events (drafts enabled) with the media partner hub tab (spec §5). */
import type { CollectionConfig, Condition } from 'payload'

import {
  GROUP,
  publishedOrStaff,
  redirectOnSlugChange,
  revalidateAfterChange,
  revalidateAfterDelete,
  slugField,
  staffOnly,
} from './shared'
import { captureBeforePublish, notifyOnChange } from './eventUpdateHooks'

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
    defaultColumns: ['name', 'startDate', 'city', 'segment', 'partnerType', '_status'],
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
            { name: 'name', type: 'text', required: true },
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
              admin: { description: 'Unchecked shows “Dates to confirm” on the site.' },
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
              admin: { description: 'Leave empty to show “Venue to be announced”.' },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'segment',
                  type: 'relationship',
                  relationTo: 'segments',
                  required: true,
                  admin: { description: 'Primary segment' },
                },
                { name: 'tradeFocus', type: 'text', required: true },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'format', type: 'text', required: true },
                {
                  name: 'audience',
                  type: 'text',
                  required: true,
                  admin: { description: '“Who you’ll meet”' },
                },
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
                  admin: { description: '“n/a” hides the row on the event page.' },
                },
              ],
            },
            { name: 'organizer', type: 'text', required: true },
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
            { name: 'about', type: 'textarea', required: true },
            { name: 'image', type: 'upload', relationTo: 'media' },
          ],
        },
        {
          label: 'Media hub',
          description: 'Shown on the event page when the media partner type is “Media partner”.',
          admin: { condition: isPartner },
          fields: [
            { name: 'hubBlurb', label: 'Intro', type: 'textarea' },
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
                      admin: { description: 'e.g. Jan 5' },
                    },
                    { name: 'tag', type: 'text', required: true },
                  ],
                },
                { name: 'title', type: 'text', required: true },
                { name: 'excerpt', type: 'textarea', required: true },
                { name: 'url', type: 'text' },
              ],
            },
            {
              name: 'videos',
              label: 'From the floor (videos)',
              type: 'array',
              admin: { initCollapsed: true },
              fields: [
                { name: 'title', type: 'text', required: true },
                {
                  type: 'row',
                  fields: [
                    { name: 'who', type: 'text', required: true },
                    { name: 'duration', type: 'text', required: true },
                  ],
                },
                {
                  name: 'embedUrl',
                  type: 'text',
                  admin: {
                    description:
                      'YouTube/Vimeo embed URL or an .mp4. Empty shows “Interview video coming soon”.',
                  },
                },
                { name: 'thumbnail', type: 'upload', relationTo: 'media' },
              ],
            },
            {
              name: 'gallery',
              label: 'Photo gallery',
              type: 'array',
              admin: { initCollapsed: true },
              fields: [
                { name: 'caption', type: 'text', required: true },
                { name: 'image', type: 'upload', relationTo: 'media' },
                {
                  name: 'size',
                  type: 'select',
                  required: true,
                  defaultValue: 'normal',
                  options: [
                    { label: 'Normal', value: 'normal' },
                    { label: 'Wide', value: 'wide' },
                    { label: 'Tall', value: 'tall' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    slugField('name'),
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
      name: 'notifyAttendees',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        position: 'sidebar',
        description:
          'Email attendees and subscribers when dates, location or status change. Uncheck to publish without emailing; it switches back on after the save.',
      },
    },
  ],
  hooks: {
    beforeChange: [captureBeforePublish],
    afterChange: [
      revalidateAfterChange,
      redirectOnSlugChange((s) => `/events/${s}`),
      notifyOnChange,
    ],
    afterDelete: [revalidateAfterDelete],
  },
}
