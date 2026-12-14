/**
 * Site settings and static-page SEO (becomes the `site-settings` global and the
 * `pages` collection in Phase 2). Copy comes from design/reference-ui.html.
 */
import type { PageSeo, SiteSettings } from '@/lib/types'

import {
  DEFAULT_GALLERY_BATCH,
  DEFAULT_GALLERY_INITIAL,
  DEFAULT_GALLERY_RATIO,
} from '@/lib/gallery-layout'

import { HOME_META_DESCRIPTION } from './copy'

/** The "Show on" switches come from the database (all on until saved). */
export const SITE_SETTINGS: Omit<SiteSettings, 'showOn'> = {
  siteName: 'Construction Owners Events',
  titleTemplate: '%s | Construction Owners Events',
  defaultTitle: 'Construction Owners Events 2027 | Find construction events worth the trip',
  defaultDescription: HOME_META_DESCRIPTION,
  organization: {
    name: 'Construction Owners',
    url: 'https://www.constructionowners.com',
    logoPath: '/brand/logo-full.png',
  },
  galleryAspectRatio: DEFAULT_GALLERY_RATIO,
  galleryInitialCount: DEFAULT_GALLERY_INITIAL,
  galleryBatchSize: DEFAULT_GALLERY_BATCH,
  // Entered by the editors in Site settings.
  postalAddress: null,
}

/** The footer text (Navigation & footer), for the seed. */
export const FOOTER_TEXT = {
  footerHeading: 'Explore construction events',
  footerSubheading: 'Guides to the 2027 construction event calendar by trade, place and audience.',
  footerDisclaimer:
    'Listings come from organizer sites and industry calendars. Events marked “Dates to confirm” come from third-party listings, so check with the organizer before booking travel. When you mark yourself as going or download a guide, we keep your name, company and role to send event updates and show attendance by role. Names are never shown publicly.',
}

export const PAGES: PageSeo[] = [
  {
    route: '/',
    title: 'Construction Owners Events 2027 | Find construction events worth the trip',
    seo: null,
  },
  { route: '/events', title: 'All 2027 construction events', seo: null },
  { route: '/calendar', title: '2027 construction events calendar', seo: null },
  { route: '/my-events', title: 'My events', seo: null },
]
