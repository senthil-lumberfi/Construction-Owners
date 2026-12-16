/**
 * "Navigation & footer": the header links, the footer columns (automatic and custom),
 * social links, copyright line, footer bottom links and the forms' privacy note. Every
 * field is per country: Canada inherits each one from the US until it's edited
 * (src/plugins/locale-inheritance).
 * Help text: src/admin-help.ts (GLOBAL_HELP.navigation). Read by src/lib/cms.ts.
 */
import type { Field, GlobalAfterChangeHook, GlobalConfig, Where } from 'payload'

import { localize } from '@/collections/localize'
import { GROUP, revalidateSite, staffOnly } from '@/collections/shared'
import { countryOf } from '@/lib/locales'
import {
  AUTO_COLUMNS,
  COLUMN_SORTS,
  SITE_PAGES,
  validateLinkUrl,
  type AutoColumnKey,
} from '@/lib/nav'
import { SOCIAL_NETWORKS, validateSocialUrl } from '@/lib/social'
import { FORM_PRIVACY_NOTE } from '@/lib/site-pages'

const revalidate: GlobalAfterChangeHook = async ({ doc, req }) => {
  if (!req.context?.skipRevalidate) await revalidateSite()
  return doc
}

type Sibling = Record<string, unknown> | undefined
const isCustom = (_: unknown, sib: Sibling) => sib?.linkType === 'custom'
const isPage = (_: unknown, sib: Sibling) => !isCustom(_, sib)

/** The collection each automatic column lists. */
const COLUMN_COLLECTION: Record<AutoColumnKey, 'guides' | 'segments' | 'regions' | 'cities'> = {
  guides: 'guides',
  segments: 'segments',
  states: 'regions',
  cities: 'cities',
}

/** Pickers list only the items on the site being edited (the locale at the top). */
const onThisSite = ({ req }: { req: { locale?: string | null } }): Where => ({
  availableIn: { in: [countryOf(req.locale)] },
})

function autoColumn(key: AutoColumnKey): Field {
  const relationTo = COLUMN_COLLECTION[key]
  return {
    name: key,
    type: 'group',
    fields: [
      {
        type: 'row',
        fields: [
          localize({ name: 'show', type: 'checkbox', defaultValue: true, admin: { width: '34%' } }),
          localize({ name: 'heading', type: 'text', admin: { width: '66%' } }),
        ],
      },
      {
        type: 'row',
        fields: [
          localize({
            name: 'maxItems',
            type: 'number',
            min: 1,
            max: 100,
            admin: { step: 1, width: '50%' },
          }),
          localize({
            name: 'sort',
            type: 'select',
            defaultValue: 'current',
            options: COLUMN_SORTS.map((s) => ({ label: s.label, value: s.value })),
            admin: { width: '50%' },
          }),
        ],
      },
      localize({
        name: 'pin',
        type: 'relationship',
        relationTo,
        hasMany: true,
        filterOptions: onThisSite,
      }),
      localize({
        name: 'hide',
        type: 'relationship',
        relationTo,
        hasMany: true,
        filterOptions: onThisSite,
      }),
    ],
  }
}

/** A link's address: a page on this site, or (without `linkType`) always a URL. */
const urlField = (width: string, condition?: typeof isCustom): Field => ({
  name: 'url',
  type: 'text',
  validate: (value: string | null | undefined, { siblingData }: { siblingData?: Sibling }) =>
    condition && !condition(undefined, siblingData) ? true : validateLinkUrl(value),
  admin: { width, ...(condition ? { condition } : {}) },
})

export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: 'Navigation & footer',
  access: { read: () => true, update: staffOnly },
  admin: { group: GROUP.settings },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Header',
          fields: [
            localize({
              name: 'headerLinks',
              type: 'array',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', required: true, admin: { width: '50%' } },
                    {
                      name: 'linkType',
                      type: 'radio',
                      defaultValue: 'page',
                      options: [
                        { label: 'Page on this site', value: 'page' },
                        { label: 'Custom URL', value: 'custom' },
                      ],
                      admin: { layout: 'horizontal', width: '50%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'page',
                      type: 'select',
                      options: SITE_PAGES.map((p) => ({ label: p.label, value: p.value })),
                      validate: (value: unknown, { siblingData }: { siblingData?: Sibling }) =>
                        isCustom(undefined, siblingData) || Boolean(value) || 'Choose a page.',
                      admin: { condition: isPage, width: '50%' },
                    },
                    urlField('50%', isCustom),
                    { name: 'newTab', type: 'checkbox', defaultValue: false },
                  ],
                },
              ],
            }),
          ],
        },
        {
          label: 'Footer columns',
          fields: [
            localize({ name: 'footerHeading', type: 'text', required: true }),
            localize({ name: 'footerSubheading', type: 'text', required: true }),
            {
              name: 'autoColumns',
              type: 'group',
              fields: AUTO_COLUMNS.map(autoColumn),
            },
            localize({
              name: 'footerColumns',
              type: 'array',
              fields: [
                { name: 'heading', type: 'text', required: true },
                {
                  name: 'links',
                  type: 'array',
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        { name: 'label', type: 'text', required: true, admin: { width: '40%' } },
                        urlField('40%'),
                        { name: 'newTab', type: 'checkbox', defaultValue: false },
                      ],
                    },
                  ],
                },
              ],
            }),
          ],
        },
        {
          label: 'Footer bottom',
          fields: [
            // Optional: empty hides the line.
            localize({ name: 'footerDisclaimer', type: 'textarea' }),
            {
              name: 'social',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: SOCIAL_NETWORKS.map(({ key }): Field =>
                    localize({
                      name: key,
                      type: 'text',
                      validate: validateSocialUrl,
                      admin: { width: '33%' },
                    }),
                  ),
                },
              ],
            },
            localize({ name: 'copyright', type: 'text' }),
            localize({
              name: 'bottomLinks',
              type: 'array',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', required: true, admin: { width: '50%' } },
                    urlField('50%'),
                  ],
                },
              ],
            }),
          ],
        },
        {
          label: 'Privacy',
          fields: [
            // Under the "I'm going", event guide and "Get updates" forms. The words in
            // [square brackets] link to the privacy policy page once it's published.
            localize({
              name: 'formPrivacyNote',
              type: 'textarea',
              defaultValue: FORM_PRIVACY_NOTE,
            }),
          ],
        },
      ],
    },
  ],
  hooks: { afterChange: [revalidate] },
}
