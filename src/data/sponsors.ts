/** The Lumber ad from design/reference-live.html (`AD`). */
import type { SponsorPlacement } from '@/lib/types'

export interface SponsorSeed {
  name: string
  wordmark: string
  headline: string
  body: string
  ctaLabel: string
  url: string
  placements: SponsorPlacement[]
  active: boolean
  startDate: string | null
  endDate: string | null
}

export const SPONSORS: SponsorSeed[] = [
  {
    name: 'Lumber',
    wordmark: 'Lumber',
    headline: 'Payroll built for construction',
    body: 'Lumber runs certified payroll, union fringes, prevailing wage and crew time tracking in one place, so your office isn’t rebuilding reports after every job.',
    ctaLabel: 'See how Lumber works',
    url: 'https://www.lumberfi.com/?utm_source=constructionowners&utm_medium=events_hub&utm_campaign=events_2027',
    placements: ['home', 'listing', 'event-sidebar'],
    active: true,
    startDate: null,
    endDate: null,
  },
]
