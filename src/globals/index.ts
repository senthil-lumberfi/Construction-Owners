/**
 * Globals: home settings (with the homepage banner) and site settings (spec §5).
 * Header and footer links: ./Navigation.
 */
import type { Field, GlobalAfterChangeHook, GlobalConfig } from 'payload'

import { bannerFields } from '@/collections/Banners'
import { localize, showOnGroup, showOnSection } from '@/collections/localize'
import { GROUP, revalidateSite, staffOnly } from '@/collections/shared'
import { FORM_PAGES_COPY, HOME_COPY, PLANNING_GUIDE_COPY, RUN_EVENT_COPY } from '@/data/copy'
import {
  FORM_DEFAULTS,
  type FormPageKey,
  validateEmail,
  validateFormId,
  validatePortalId,
} from '@/lib/form-pages'
import {
  DEFAULT_GALLERY_BATCH,
  DEFAULT_GALLERY_INITIAL,
  DEFAULT_GALLERY_RATIO,
  GALLERY_RATIOS,
} from '@/lib/gallery-layout'
import { hasContent } from '@/lib/hasContent'
import { COUNTRIES } from '@/lib/locales'
import {
  DEFAULT_HUBSPOT_REGION,
  HUBSPOT_REGIONS,
  RUN_EVENT_ACTIONS,
  validateHubSpotFormId,
  validateHubSpotPortalId,
  validateOptionalLinkUrl,
} from '@/lib/run-event'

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
        ? { name: key, type: 'textarea', localized: true, defaultValue: value }
        : { name: key, type: 'text', localized: true, defaultValue: value },
    ),
  }
}

/** One card of the "Run an event" block; every field per country (Canada inherits). */
type Sibling = Record<string, unknown> | undefined
const isHubSpotAction = (_: unknown, sib: Sibling) => sib?.action === 'hubspot'
const isLinkAction = (_: unknown, sib: Sibling) => !isHubSpotAction(_, sib)

function runEventCard(name: 'list' | 'partner', withBadge: boolean): Field {
  const copy = RUN_EVENT_COPY[name]
  return {
    name,
    type: 'group',
    fields: [
      {
        type: 'row',
        fields: [
          localize({
            name: 'title',
            type: 'text',
            defaultValue: copy.title,
            admin: { width: withBadge ? '70%' : '100%' },
          }),
          ...(withBadge
            ? [
                localize({
                  name: 'badge',
                  type: 'text',
                  defaultValue: RUN_EVENT_COPY.list.badge,
                  admin: { width: '30%' },
                }),
              ]
            : []),
        ],
      },
      localize({ name: 'text', type: 'textarea', defaultValue: copy.text }),
      {
        type: 'row',
        fields: [
          localize({
            name: 'buttonLabel',
            type: 'text',
            defaultValue: copy.buttonLabel,
            admin: { width: '50%' },
          }),
          // "Link" by default, so settings saved before the choice keep working.
          localize({
            name: 'action',
            type: 'select',
            defaultValue: 'link',
            options: RUN_EVENT_ACTIONS.map((a) => ({ label: a.label, value: a.value })),
            admin: { width: '50%', isClearable: false },
          }),
        ],
      },
      // No default links or IDs: the button shows only once its action is complete.
      localize({
        name: 'url',
        type: 'text',
        validate: validateOptionalLinkUrl,
        admin: { condition: isLinkAction },
      }),
      {
        type: 'row',
        admin: { condition: isHubSpotAction },
        fields: [
          localize({
            name: 'hubspotPortalId',
            type: 'text',
            validate: validateHubSpotPortalId,
            admin: { width: '30%', condition: isHubSpotAction },
          }),
          localize({
            name: 'hubspotFormId',
            type: 'text',
            validate: validateHubSpotFormId,
            admin: { width: '45%', condition: isHubSpotAction },
          }),
          localize({
            name: 'hubspotRegion',
            type: 'select',
            defaultValue: DEFAULT_HUBSPOT_REGION,
            options: HUBSPOT_REGIONS.map((r) => ({ label: r, value: r })),
            admin: { width: '25%', isClearable: false, condition: isHubSpotAction },
          }),
        ],
      },
    ],
  }
}

/**
 * "Run an event" block on the homepage, right below Featured events: src/lib/run-event.ts.
 * Off on both sites until "Show block" is ticked.
 */
const runEventGroup: Field = {
  name: 'runEvent',
  label: 'Run an event block',
  type: 'group',
  fields: [
    {
      name: 'show',
      type: 'group',
      admin: { hideGutter: true },
      fields: [
        {
          type: 'row',
          fields: COUNTRIES.map((c): Field => ({
            name: c.code,
            label: c.short,
            type: 'checkbox',
            defaultValue: false,
            admin: { width: 'auto' },
          })),
        },
      ],
    },
    localize({ name: 'heading', type: 'text', defaultValue: RUN_EVENT_COPY.heading }),
    runEventCard('list', true),
    runEventCard('partner', false),
  ],
}

/** One form page's own fields: its HubSpot form, heading and intro. */
function formPageFields(key: FormPageKey): Field {
  const copy = FORM_PAGES_COPY[key]
  return {
    name: key,
    type: 'group',
    fields: [
      localize({
        name: 'formId',
        type: 'text',
        defaultValue: FORM_DEFAULTS.formIds[key],
        validate: validateFormId,
      }),
      localize({ name: 'heading', type: 'text', defaultValue: copy.heading }),
      localize({ name: 'intro', type: 'textarea', defaultValue: copy.intro }),
    ],
  }
}

/**
 * The HubSpot form pages, /submit-event and /media-partner (src/lib/form-pages.ts).
 * Every field per country: Canada inherits the US value until it's changed.
 */
const formPagesGroup: Field = {
  name: 'formPages',
  type: 'group',
  fields: [
    {
      type: 'row',
      fields: [
        localize({
          name: 'hubspotPortalId',
          type: 'text',
          defaultValue: FORM_DEFAULTS.hubspotPortalId,
          validate: validatePortalId,
          admin: { width: '50%' },
        }),
        localize({
          name: 'hubspotRegion',
          type: 'select',
          defaultValue: FORM_DEFAULTS.hubspotRegion,
          options: HUBSPOT_REGIONS.map((r) => ({ label: r, value: r })),
          admin: { width: '50%', isClearable: false },
        }),
      ],
    },
    localize({ name: 'contactEmail', type: 'text', validate: validateEmail }),
    formPageFields('submitEvent'),
    formPageFields('mediaPartner'),
  ],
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
        // Per country: Canada can pick its own; empty falls back to the US pick.
        localize({
          name: 'heroEvent',
          label: 'Hero event',
          type: 'relationship',
          relationTo: 'events',
          filterOptions: { _status: { equals: 'published' } },
          // The warning under it mentions the Canada hero fallback (link-availability).
          custom: { linkWarning: { hero: true } },
        }),
        localize({ name: 'heroBadge', type: 'text', defaultValue: 'Most anticipated' }),
      ],
    },
    localize({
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
              // Warns when the page isn't on the site being edited (left out there).
              admin: {
                components: {
                  afterInput: [
                    {
                      path: '/components/admin/LinkAvailability#LinkAvailability',
                      clientProps: { mode: 'path' },
                    },
                  ],
                },
              },
            },
          ],
        },
      ],
    }),
    localize({
      name: 'featuredCities',
      type: 'relationship',
      relationTo: 'cities',
      hasMany: true,
    }),
    // The homepage's banner spot (after "Coming up next"): src/components/banners.
    // Per country, field by field: Canada can choose its own mode and banner; each
    // field it leaves empty inherits the US one.
    {
      name: 'homepageBanner',
      type: 'group',
      fields: [
        localize({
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
        }),
        ...bannerFields({
          wide: 'desktopImage',
          narrow: 'mobileImage',
          requiredMessage: 'Upload the desktop image.',
          layout: 'embedded',
          inUse: isCustom,
        }),
        localize({
          name: 'fallbackOutsideDates',
          type: 'checkbox',
          defaultValue: false,
          admin: { condition: isCustom },
        }),
      ],
    },
    copyGroup('heroCopy', HOME_COPY.hero, ['lede']),
    copyGroup('featuredCopy', HOME_COPY.featured),
    copyGroup('sectionCopy', HOME_COPY.sections),
    runEventGroup,
    showOnGroup([
      showOnSection('featured', 'Featured events'),
      showOnSection('top10', 'Top 10 guide'),
      showOnSection('segments', 'Browse by segment'),
      showOnSection('upcoming', 'Coming up next'),
      showOnSection('banner', 'Sponsored banner'),
      showOnSection('states', 'By state and province'),
      showOnSection('months', 'By month'),
    ]),
  ],
  hooks: { afterChange: [revalidate] },
}

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'SEO defaults',
  access,
  admin: { group: GROUP.settings },
  fields: [
    {
      // One setting for both sites (not per country).
      name: 'showUndatedEvents',
      type: 'checkbox',
      defaultValue: false,
    },
    localize({ name: 'siteName', type: 'text', required: true }),
    {
      type: 'row',
      fields: [
        localize({
          name: 'titleTemplate',
          type: 'text',
          required: true,
        }),
        localize({ name: 'defaultTitle', type: 'text', required: true }),
      ],
    },
    localize({
      name: 'defaultDescription',
      label: 'Default meta description',
      type: 'textarea',
      required: true,
    }),
    {
      name: 'organization',
      type: 'group',
      fields: [
        {
          type: 'row',
          fields: [
            localize({ name: 'name', type: 'text', required: true }),
            { name: 'url', type: 'text', required: true },
            { name: 'logoPath', type: 'text', required: true },
          ],
        },
      ],
    },
    localize({ name: 'footerHeading', type: 'text', required: true }),
    localize({ name: 'footerSubheading', type: 'text', required: true }),
    localize({ name: 'footerDisclaimer', type: 'textarea', required: true }),
    localize({
      // Required on save (anti-spam law: every email carries it). Not a database
      // constraint, so existing settings stay valid until an editor adds it.
      // Per country (a Canadian address can be added); empty falls back to the US one.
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
    }),
    formPagesGroup,
    {
      name: 'planningGuide',
      type: 'group',
      fields: [
        localize({ name: 'kicker', type: 'text', defaultValue: PLANNING_GUIDE_COPY.kicker }),
        localize({
          name: 'beforeYouGo',
          type: 'array',
          defaultValue: PLANNING_GUIDE_COPY.beforeYouGo.map((text) => ({ text })),
          fields: [{ name: 'text', type: 'text', required: true }],
        }),
        localize({
          name: 'partnerNote',
          type: 'textarea',
          defaultValue: PLANNING_GUIDE_COPY.partnerNote,
        }),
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
    showOnGroup([
      showOnSection('segmentIntro', 'Segment page intro'),
      showOnSection('stateIntro', 'State and province page intro'),
      showOnSection('cityIntro', 'City page intro'),
      showOnSection('monthIntro', 'Month page intro'),
      showOnSection('guideIntro', 'Guide page intro'),
    ]),
  ],
  hooks: { afterChange: [revalidate] },
}
