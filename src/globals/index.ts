/** Globals: home settings and site settings (spec §5). */
import type { GlobalAfterChangeHook, GlobalConfig } from 'payload'

import { GROUP, revalidateSite, staffOnly } from '@/collections/shared'

const revalidate: GlobalAfterChangeHook = async ({ doc, req }) => {
  if (!req.context?.skipRevalidate) await revalidateSite()
  return doc
}

const access = { read: () => true, update: staffOnly }

export const HomeSettings: GlobalConfig = {
  slug: 'home-settings',
  label: 'Home settings',
  access,
  admin: { group: GROUP.homepage },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'heroEvent',
          label: 'Hero event',
          type: 'relationship',
          relationTo: 'events',
          filterOptions: { _status: { equals: 'published' } },
          admin: { description: 'The big card at the top of the homepage.' },
        },
        { name: 'heroBadge', type: 'text', defaultValue: 'Most anticipated' },
      ],
    },
    {
      name: 'quickLinks',
      type: 'array',
      admin: { description: 'Chips under the homepage search.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true },
            {
              name: 'path',
              type: 'text',
              required: true,
              admin: { description: 'Internal path, e.g. /cities/las-vegas' },
              validate: (v: string | null | undefined) =>
                (v ?? '').startsWith('/') || 'Use an internal path starting with /',
            },
          ],
        },
      ],
    },
    {
      name: 'featuredCities',
      type: 'relationship',
      relationTo: 'cities',
      hasMany: true,
      admin: {
        description:
          'City guides linked from the footer (first 9) and the city pages. Footer states are automatic: the 9 with the most events.',
      },
    },
  ],
  hooks: { afterChange: [revalidate] },
}

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'SEO defaults',
  access,
  admin: { group: GROUP.settings },
  fields: [
    { name: 'siteName', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        {
          name: 'titleTemplate',
          type: 'text',
          required: true,
          admin: { description: '%s is replaced by the page title.' },
        },
        { name: 'defaultTitle', type: 'text', required: true },
      ],
    },
    {
      name: 'defaultDescription',
      label: 'Default meta description',
      type: 'textarea',
      required: true,
    },
    {
      name: 'organization',
      type: 'group',
      admin: { description: 'Used in structured data (JSON-LD).' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'name', type: 'text', required: true },
            { name: 'url', type: 'text', required: true },
            { name: 'logoPath', type: 'text', required: true },
          ],
        },
      ],
    },
    { name: 'footerHeading', type: 'text', required: true },
    { name: 'footerSubheading', type: 'text', required: true },
    { name: 'footerDisclaimer', type: 'textarea', required: true },
  ],
  hooks: { afterChange: [revalidate] },
}
