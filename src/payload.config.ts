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
import { HomeBanners } from './collections/HomeBanners'
import { Guides, Media, Pages, Sponsors, Users } from './collections/Content'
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
import { Cities, Regions, Segments } from './collections/Taxonomy'
import { HomeSettings, SiteSettings } from './globals'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')

/** Public path of a document, for SEO previews and canonical defaults. */
const PATHS: Record<string, (slug: string) => string> = {
  events: (s) => `/events/${s}`,
  segments: (s) => `/segments/${s}`,
  regions: (s) => `/states/${s}`,
  cities: (s) => `/cities/${s}`,
  guides: (s) => `/guides/${s}`,
}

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
      return str(doc.title)
  }
  return globalSlug === 'site-settings' ? str(doc.defaultTitle) : ''
}

const generateDescription = ({ doc }: { doc: SeoDoc }) =>
  str(doc.about) || str(doc.intro) || str(doc.description) || str(doc.defaultDescription)

const generateURL: GenerateURL<SeoDoc> = ({ doc, collectionSlug }) => {
  if (collectionSlug === 'pages') return SITE_URL + str(doc.route)
  const toPath = collectionSlug ? PATHS[collectionSlug] : undefined
  return toPath && doc.slug ? SITE_URL + toPath(str(doc.slug)) : SITE_URL
}

const seoExtraFields: Field[] = [
  {
    name: 'canonicalURL',
    label: 'Canonical URL',
    type: 'text',
  },
  {
    name: 'noindex',
    label: 'Hide from search engines (noindex)',
    type: 'checkbox',
    defaultValue: false,
  },
  { name: 'includeInSitemap', type: 'checkbox', defaultValue: true },
]

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' | Construction Owners Events admin' },
    importMap: { baseDir: path.resolve(dirname) },
    components: {
      afterNavLinks: ['/components/admin/InsightsNavLink'],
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
    Segments,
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
    // Last: its Homepage group then stays at the end of the admin menu, after Site settings.
    HomeBanners,
  ],
  globals: [HomeSettings, SiteSettings],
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
      collections: ['events', 'segments', 'regions', 'cities', 'guides', 'pages'],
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
    // Last, so it also labels the fields and tabs the plugins above add.
    adminHelp(),
  ],
})
