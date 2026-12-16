import { postgresAdapter } from '@payloadcms/db-postgres'
import { resendAdapter } from '@payloadcms/email-resend'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { seoPlugin } from '@payloadcms/plugin-seo'
import type { GenerateTitle, GenerateURL } from '@payloadcms/plugin-seo/types'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import path from 'path'
import { buildConfig, type Field } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { adminHelp } from './admin-help'
import { Banners } from './collections/Banners'
import { Guides, Media, Pages, SitePages, Sponsors, Users } from './collections/Content'
import { Events } from './collections/Events'
import {
  EmailLog,
  EventSubscriptions,
  GuideDownloads,
  RsvpCancellations,
  Rsvps,
  Visitors,
} from './collections/Leads'
import { GROUP, isStaff, staffOnly } from './collections/shared'
import { Cities, EventTypes, Regions, Segments } from './collections/Taxonomy'
import { HomeSettings, SiteSettings } from './globals'
import { Navigation } from './globals/Navigation'
import { docPath, type DocKind } from './lib/locale-paths'
import { DEFAULT_LOCALE, LOCALES, isLocale, prefixOf } from './lib/locales'
import { routesFor } from './lib/routes'
import { deploymentUrl, siteUrl, trustedOrigins } from './lib/site-url'
import { linkAvailability } from './plugins/link-availability'
import { localeInheritance } from './plugins/locale-inheritance'
import { adminLocaleLists } from './plugins/admin-locale-lists'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const SITE_URL = siteUrl()

/** Collections with a public page per document (paths per locale: src/lib/locale-paths.ts). */
const DOC_KINDS: string[] = [
  'events',
  'segments',
  'regions',
  'cities',
  'guides',
] satisfies DocKind[]

type SeoDoc = Record<string, unknown>
const str = (v: unknown) => (typeof v === 'string' ? v : '')

/** Auto titles (spec §8); the site title template adds “| Construction Owners Events”. */
const generateTitle: GenerateTitle<SeoDoc> = ({ doc, collectionSlug, globalSlug }) => {
  switch (collectionSlug) {
    case 'events':
      return str(doc.name)
    case 'segments':
      return `${str(doc.label)} events in 2027`
    case 'regions':
      return `Construction events in ${str(doc.name)}, 2027`
    case 'cities':
      return `${str(doc.name)} construction events and trade shows, 2027`
    case 'guides':
    case 'pages':
    case 'site-pages':
      return str(doc.title)
  }
  return globalSlug === 'site-settings' ? str(doc.defaultTitle) : ''
}

const generateDescription = ({ doc }: { doc: SeoDoc }) =>
  str(doc.about) || str(doc.intro) || str(doc.description) || str(doc.defaultDescription)

const generateURL: GenerateURL<SeoDoc> = ({ doc, collectionSlug, locale }) => {
  const loc = isLocale(locale) ? locale : DEFAULT_LOCALE
  if (collectionSlug === 'pages') {
    const route = str(doc.route)
    return SITE_URL + (prefixOf(loc) ? `${prefixOf(loc)}${route === '/' ? '' : route}` : route)
  }
  if (collectionSlug === 'site-pages' && doc.slug) {
    return SITE_URL + routesFor(loc).page(str(doc.slug))
  }
  if (collectionSlug && DOC_KINDS.includes(collectionSlug) && doc.slug) {
    return SITE_URL + docPath(collectionSlug as DocKind, str(doc.slug), loc)
  }
  return SITE_URL + prefixOf(loc)
}

// Per locale, like the plugin's own title, description and image.
const seoExtraFields: Field[] = [
  {
    name: 'canonicalURL',
    label: 'Canonical URL',
    type: 'text',
    localized: true,
  },
  {
    name: 'noindex',
    label: 'Hide from search engines (noindex)',
    type: 'checkbox',
    defaultValue: false,
    localized: true,
  },
  { name: 'includeInSitemap', type: 'checkbox', defaultValue: true, localized: true },
]

export default buildConfig({
  // This deployment's own address (a preview's branch URL on previews), and the
  // origins allowed to make signed-in requests: without its own origin here, a
  // preview's admin can view but every save is refused (see src/lib/site-url.ts).
  serverURL: deploymentUrl() ?? undefined,
  csrf: trustedOrigins(),
  cors: trustedOrigins(),
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' | Construction Owners Events admin' },
    importMap: { baseDir: path.resolve(dirname) },
    components: {
      afterNavLinks: ['/components/admin/InsightsNavLink'],
      // "How Canada works" (full guide for editors: docs/localization.md).
      beforeDashboard: ['/components/admin/HowCanadaWorks#HowCanadaWorks'],
      views: {
        insights: {
          Component: '/components/admin/Insights',
          path: '/insights',
          meta: { title: 'Insights' },
        },
      },
    },
  },
  collections: [
    Events,
    Guides,
    SitePages,
    Segments,
    EventTypes,
    Regions,
    Cities,
    Media,
    Banners,
    Sponsors,
    Visitors,
    Rsvps,
    RsvpCancellations,
    EventSubscriptions,
    GuideDownloads,
    EmailLog,
    Pages,
    Users,
  ],
  globals: [HomeSettings, SiteSettings, Navigation],
  // US and Canada content (src/lib/locales.ts). An empty Canada field shows the US value
  // and is shown as "Inherited from US" in the admin (src/plugins/locale-inheritance.ts).
  localization: {
    locales: LOCALES.map((l) => ({ code: l.code, label: l.label })),
    defaultLocale: DEFAULT_LOCALE,
    fallback: true,
  },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
    // Schema changes go through migrations only (run on every Vercel deploy).
    push: false,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  email: process.env.RESEND_API_KEY
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY,
        defaultFromAddress: process.env.EMAIL_FROM || 'events@constructionowners.com',
        defaultFromName: 'Construction Owners Events',
      })
    : undefined,
  sharp,
  plugins: [
    seoPlugin({
      collections: ['events', 'segments', 'regions', 'cities', 'guides', 'pages', 'site-pages'],
      globals: ['site-settings'],
      uploadsCollection: 'media',
      tabbedUI: true,
      generateTitle,
      generateDescription,
      generateURL,
      fields: ({ defaultFields }) => [...defaultFields, ...seoExtraFields],
    }),
    redirectsPlugin({
      collections: ['events', 'segments', 'regions', 'cities', 'guides'],
      redirectTypes: ['301', '302'],
      overrides: {
        admin: { group: GROUP.settings },
        access: { read: () => true, create: staffOnly, update: staffOnly, delete: staffOnly },
      },
    }),
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      // Keep the plugin's fields (_objectKey) in the schema even without a token,
      // so migrations don't depend on which env they were generated in.
      alwaysInsertFields: true,
      collections: { media: true },
      // Files go from the browser straight to Blob, so uploads aren't capped by
      // Vercel's 4.5 MB request limit. Only signed-in staff get an upload token.
      clientUploads: { access: ({ req }) => isStaff(req.user) },
      token: process.env.BLOB_READ_WRITE_TOKEN || '',
    }),
    // After the plugins above, so it also labels the fields and tabs they add.
    adminHelp(),
    // Last: Canada inherits every localized field from the US until edited,
    // including the SEO plugin's fields.
    localeInheritance(),
    // After it, so the warning sits under the "Inherited from US" tag.
    linkAvailability(),
    // Admin lists follow the Locale: country filter, inherited titles, search.
    adminLocaleLists(),
  ],
})
