/** Globals: home settings (with the homepage banner) and site settings (spec §5). */
import type { Field, GlobalAfterChangeHook, GlobalConfig } from 'payload'

import { bannerFields } from '@/collections/Banners'
import { GROUP, revalidateSite, staffOnly } from '@/collections/shared'
import { HOME_COPY, PLANNING_GUIDE_COPY } from '@/data/copy'
import {
  DEFAULT_GALLERY_BATCH,
  DEFAULT_GALLERY_INITIAL,
  DEFAULT_GALLERY_RATIO,
  GALLERY_RATIOS,
} from '@/lib/gallery-layout'
import { hasContent } from '@/lib/hasContent'
import { SOCIAL_NETWORKS, validateSocialUrl } from '@/lib/social'

const revalidate: GlobalAfterChangeHook = async ({ doc, req }) => {
  if (!req.context?.skipRevalidate) await revalidateSite()
  return doc
}

const access = { read: () => true, update: staffOnly }

/** Homepage banner: its own fields apply only when "Custom banner" is chosen. */
const isCustom = (_: unknown, sib: Record<string, unknown> | undefined) =>
  (sib?.mode ?? 'custom') === 'custom'

/** A group of text fields whose defaults are the design's wording (src/data/copy.ts). */
function copyGroup(name: string, defaults: Record<string, string>, long: string[] = []): Field {
  return {
    name,
    type: 'group',
    fields: Object.entries(defaults).map(([key, value]): Field =>
      long.includes(key)
        ? { name: key, type: 'textarea', defaultValue: value }
        : { name: key, type: 'text', defaultValue: value },
    ),
  }
}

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
        },
        { name: 'heroBadge', type: 'text', defaultValue: 'Most anticipated' },
      ],
    },
    {
      name: 'quickLinks',
      type: 'array',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true },
            {
              name: 'path',
              type: 'text',
              required: true,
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
    },
    {
      name: 'footerStates',
      type: 'relationship',
      relationTo: 'regions',
      hasMany: true,
    },
    // The homepage's banner spot (after "Coming up next"): src/components/banners.
    {
      name: 'homepageBanner',
      type: 'group',
      fields: [
        {
          name: 'mode',
          type: 'radio',
          required: true,
          defaultValue: 'custom',
          options: [
            { label: 'Hidden', value: 'hidden' },
            { label: 'Custom banner', value: 'custom' },
            { label: 'Site-wide banners', value: 'site' },
          ],
          admin: { layout: 'horizontal' },
        },
        ...bannerFields({
          wide: 'desktopImage',
          narrow: 'mobileImage',
          requiredMessage: 'Upload the desktop image.',
          layout: 'embedded',
          inUse: isCustom,
        }),
        {
          name: 'fallbackOutsideDates',
          type: 'checkbox',
          defaultValue: false,
          admin: { condition: isCustom },
        },
      ],
    },
    copyGroup('heroCopy', HOME_COPY.hero, ['lede']),
    copyGroup('featuredCopy', HOME_COPY.featured),
    copyGroup('sectionCopy', HOME_COPY.sections),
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
    {
      // Required on save (anti-spam law: every email carries it). Not a database
      // constraint, so existing settings stay valid until an editor adds it.
      name: 'postalAddress',
      label: 'Company postal address',
      type: 'textarea',
      validate: (
        value: string | null | undefined,
        { req }: { req: { context?: Record<string, unknown> } },
      ) =>
        Boolean(req.context?.seeding) ||
        hasContent(value) ||
        'Required. Emails can’t legally go out without the company’s postal address.',
    },
    {
      name: 'social',
      label: 'Social links',
      type: 'group',
      fields: [
        {
          type: 'row',
          fields: SOCIAL_NETWORKS.map(({ key, label }): Field => ({
            name: key,
            label,
            type: 'text',
            validate: validateSocialUrl,
            admin: { width: '33%' },
          })),
        },
      ],
    },
    {
      name: 'planningGuide',
      type: 'group',
      fields: [
        { name: 'kicker', type: 'text', defaultValue: PLANNING_GUIDE_COPY.kicker },
        {
          name: 'beforeYouGo',
          type: 'array',
          defaultValue: PLANNING_GUIDE_COPY.beforeYouGo.map((text) => ({ text })),
          fields: [{ name: 'text', type: 'text', required: true }],
        },
        { name: 'partnerNote', type: 'textarea', defaultValue: PLANNING_GUIDE_COPY.partnerNote },
      ],
    },
    {
      name: 'galleryAspectRatio',
      type: 'select',
      required: true,
      defaultValue: DEFAULT_GALLERY_RATIO,
      options: GALLERY_RATIOS.map((r) => ({ label: r, value: r })),
    },
    {
      type: 'row',
      fields: [
        {
          name: 'galleryInitialCount',
          type: 'number',
          required: true,
          defaultValue: DEFAULT_GALLERY_INITIAL,
          min: 1,
          max: 60,
          admin: { step: 1, width: '50%' },
        },
        {
          name: 'galleryBatchSize',
          type: 'number',
          required: true,
          defaultValue: DEFAULT_GALLERY_BATCH,
          min: 1,
          max: 60,
          admin: { step: 1, width: '50%' },
        },
      ],
    },
  ],
  hooks: { afterChange: [revalidate] },
}
