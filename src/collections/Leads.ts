/**
 * Visitor data (spec §5). Written only by server actions through the Local API.
 * Visitors and RSVPs are admin-only; editors can read the other lead lists.
 */
import type { CollectionConfig, SelectField } from 'payload'

import { CANCEL_REASONS, CANCEL_NOTE_MAX, ROLES, SIZES } from '@/data/options'
import { DEFAULT_LOCALE, LOCALES } from '@/lib/locales'

import { GROUP, adminOnly, staffOnly } from './shared'

const adminAccess = { read: adminOnly, create: adminOnly, update: adminOnly, delete: adminOnly }
const leadAccess = { read: staffOnly, create: adminOnly, update: adminOnly, delete: adminOnly }

const options = (values: readonly string[]) => values.map((v) => ({ label: v, value: v }))

/**
 * The site (locale) a lead was made on. Its emails use that locale's wording and
 * links. Visitors themselves are shared by both sites (one per email), and
 * unsubscribing stops email from both sites.
 */
const siteField: SelectField = {
  name: 'locale',
  label: 'Site',
  type: 'select',
  required: true,
  defaultValue: DEFAULT_LOCALE,
  options: LOCALES.map((l) => ({ label: l.label, value: l.code })),
  admin: { readOnly: true },
}

export const Visitors: CollectionConfig = {
  slug: 'visitors',
  labels: { singular: 'Visitor', plural: 'Visitors' },
  access: adminAccess,
  admin: {
    group: GROUP.leads,
    useAsTitle: 'email',
    defaultColumns: ['email', 'fullName', 'company', 'role', 'fieldEmployees', 'emailOptIn'],
  },
  hooks: {
    // Deleting a visitor (e.g. a privacy request) also deletes their RSVPs, guide
    // downloads and cancellations, which require a visitor; alert sign-ups and the
    // email log keep their rows with the visitor link cleared.
    beforeDelete: [
      async ({ id, req }) => {
        for (const collection of ['rsvps', 'guide-downloads', 'rsvp-cancellations'] as const) {
          await req.payload.delete({ collection, where: { visitor: { equals: id } }, req })
        }
      },
    ],
  },
  fields: [
    {
      name: 'email',
      type: 'email',
      required: true,
      unique: true,
      index: true,
      hooks: {
        beforeValidate: [
          ({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value),
        ],
      },
    },
    {
      type: 'row',
      fields: [
        { name: 'fullName', type: 'text', required: true },
        { name: 'company', type: 'text', required: true },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'role', type: 'select', required: true, options: options(ROLES) },
        { name: 'fieldEmployees', type: 'select', required: true, options: options(SIZES) },
        { name: 'mainSegment', type: 'relationship', relationTo: 'segments' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'emailOptIn', type: 'checkbox', defaultValue: false },
        { name: 'optInAt', type: 'date', admin: { readOnly: true } },
        {
          name: 'emailStatus',
          type: 'select',
          required: true,
          defaultValue: 'ok',
          options: [
            { label: 'OK', value: 'ok' },
            { label: 'Bounced', value: 'bounced' },
            { label: 'Unsubscribed', value: 'unsubscribed' },
          ],
        },
      ],
    },
    // CASL: the Canada profile form's opt-in box starts unticked; ticking it is
    // consent. Kept as proof: when, IP country and which wording (latest consent).
    {
      type: 'row',
      fields: [
        {
          name: 'optInConsentAt',
          type: 'date',
          admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
        },
        { name: 'optInConsentCountry', type: 'text', maxLength: 2, admin: { readOnly: true } },
        { name: 'optInConsentWording', type: 'text', admin: { readOnly: true } },
      ],
    },
    { name: 'unsubscribeToken', type: 'text', index: true, admin: { hidden: true } },
  ],
}

export const Rsvps: CollectionConfig = {
  slug: 'rsvps',
  labels: { singular: 'RSVP', plural: 'RSVPs' },
  access: adminAccess,
  admin: {
    group: GROUP.leads,
    defaultColumns: ['email', 'visitor', 'event', 'locale', 'createdAt'],
  },
  fields: [
    { name: 'visitor', type: 'relationship', relationTo: 'visitors', required: true, index: true },
    { name: 'event', type: 'relationship', relationTo: 'events', required: true, index: true },
    siteField,
    // Read from the visitor (no database column): the email this RSVP was made with.
    { name: 'email', type: 'text', virtual: 'visitor.email', admin: { readOnly: true } },
  ],
  indexes: [{ fields: ['visitor', 'event'], unique: true }],
}

/**
 * Why a visitor removed an event from My events. Written by the removeGoing server
 * action; the Undo in the toast deletes the record again.
 */
export const RsvpCancellations: CollectionConfig = {
  slug: 'rsvp-cancellations',
  labels: { singular: 'RSVP cancellation', plural: 'RSVP cancellations' },
  // Written only by the site (Local API); staff can read, admins can delete.
  access: { read: staffOnly, create: () => false, update: () => false, delete: adminOnly },
  admin: {
    group: GROUP.leads,
    defaultColumns: ['event', 'visitor', 'reason', 'note', 'cancelledAt'],
  },
  defaultSort: '-cancelledAt',
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'visitor',
          type: 'relationship',
          relationTo: 'visitors',
          required: true,
          index: true,
          admin: { readOnly: true },
        },
        {
          // Empty once the event is deleted; `eventName` keeps the name.
          name: 'event',
          type: 'relationship',
          relationTo: 'events',
          index: true,
          admin: { readOnly: true },
        },
        { name: 'eventName', type: 'text', admin: { readOnly: true } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'reason',
          type: 'select',
          required: true,
          options: Object.entries(CANCEL_REASONS).map(([value, label]) => ({ label, value })),
          admin: { readOnly: true },
        },
        {
          name: 'cancelledAt',
          type: 'date',
          required: true,
          defaultValue: () => new Date().toISOString(),
          admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
        },
      ],
    },
    { name: 'note', type: 'textarea', maxLength: CANCEL_NOTE_MAX, admin: { readOnly: true } },
  ],
}

export const EventSubscriptions: CollectionConfig = {
  slug: 'event-subscriptions',
  labels: { singular: 'Event subscription', plural: 'Event subscriptions' },
  access: leadAccess,
  admin: {
    group: GROUP.leads,
    useAsTitle: 'email',
    defaultColumns: ['email', 'event', 'locale', 'active', 'createdAt'],
  },
  fields: [
    {
      name: 'email',
      type: 'email',
      required: true,
      hooks: {
        beforeValidate: [
          ({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value),
        ],
      },
    },
    { name: 'event', type: 'relationship', relationTo: 'events', required: true, index: true },
    { name: 'visitor', type: 'relationship', relationTo: 'visitors' },
    { name: 'active', type: 'checkbox', defaultValue: true },
    siteField,
    // CASL (Canada's anti-spam law): the Canada site asks for consent with a checkbox.
    // Kept as proof: when, the visitor's country (from their IP) and which wording.
    {
      type: 'row',
      fields: [
        {
          name: 'consentAt',
          type: 'date',
          admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
        },
        { name: 'consentCountry', type: 'text', maxLength: 2, admin: { readOnly: true } },
        { name: 'consentWording', type: 'text', admin: { readOnly: true } },
      ],
    },
    { name: 'unsubscribeToken', type: 'text', index: true, admin: { hidden: true } },
  ],
  indexes: [{ fields: ['email', 'event'], unique: true }],
}

export const GuideDownloads: CollectionConfig = {
  slug: 'guide-downloads',
  labels: { singular: 'Guide download', plural: 'Guide downloads' },
  access: leadAccess,
  admin: { group: GROUP.leads, defaultColumns: ['visitor', 'event', 'locale', 'createdAt'] },
  fields: [
    { name: 'visitor', type: 'relationship', relationTo: 'visitors', required: true },
    { name: 'event', type: 'relationship', relationTo: 'events', required: true, index: true },
    siteField,
  ],
}

export const EmailLog: CollectionConfig = {
  slug: 'email-log',
  labels: { singular: 'Email log entry', plural: 'Email log' },
  access: leadAccess,
  admin: {
    group: GROUP.leads,
    useAsTitle: 'email',
    defaultColumns: ['email', 'event', 'type', 'status', 'sentAt'],
  },
  fields: [
    { name: 'visitor', type: 'relationship', relationTo: 'visitors' },
    { name: 'email', type: 'email', required: true },
    { name: 'event', type: 'relationship', relationTo: 'events' },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: options([
        'confirmation',
        // No longer sent; kept so older log entries stay valid.
        'reminder_14d',
        'reminder_2d',
        'update',
        'subscribe_confirm',
      ]),
    },
    {
      name: 'changeKey',
      type: 'text',
      defaultValue: '',
    },
    { name: 'resendId', type: 'text' },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'sent',
      // Skipped: deliberately not sent (test mode, a preview without test
      // recipients, or no Resend key); logged so it's visible here.
      options: options([
        'sent',
        'bounced',
        'complained',
        'skipped_test',
        'skipped_no_test_list',
        'skipped_no_key',
      ]),
    },
    { name: 'sentAt', type: 'date' },
  ],
  // One send per recipient + event + type (+ change).
  indexes: [{ fields: ['email', 'event', 'type', 'changeKey'], unique: true }],
}
