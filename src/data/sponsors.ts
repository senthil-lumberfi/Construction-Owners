/** The Lumber ad from design/reference-ui.html (`adHTML`): a sponsor and its text banner. */
import type { BannerPage, TextBanner } from '@/lib/types'

import { LUMBER_URL } from './copy'

export interface SponsorSeed {
  name: string
  url: string | null
}

export type BannerSeed = Pick<
  TextBanner,
  | 'name'
  | 'kind'
  | 'wordmark'
  | 'headline'
  | 'body'
  | 'buttonLabel'
  | 'linkUrl'
  | 'newTab'
  | 'showLabel'
  | 'active'
  | 'startDate'
  | 'endDate'
  | 'priority'
  | 'pages'
  | 'position'
> & { sponsor: string }

export const SPONSORS: SponsorSeed[] = [{ name: 'Lumber', url: LUMBER_URL }]

/** Where the design shows the ad: Home, the listing pages and the event sidebar. */
const DESIGN_PAGES: BannerPage[] = ['home', 'segment', 'state', 'city', 'month', 'guide', 'event']

export const BANNERS: BannerSeed[] = [
  {
    name: 'Lumber',
    sponsor: 'Lumber',
    kind: 'text',
    wordmark: 'Lumber',
    headline: 'Payroll built for construction',
    body: 'Lumber runs certified payroll, union fringes, prevailing wage and crew time tracking in one place, so your office isn’t rebuilding reports after every job.',
    buttonLabel: 'See how Lumber works',
    linkUrl: LUMBER_URL,
    newTab: true,
    showLabel: true,
    active: true,
    startDate: null,
    endDate: null,
    priority: 0,
    pages: DESIGN_PAGES,
    position: 'default',
  },
]
