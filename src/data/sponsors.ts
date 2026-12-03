/** The Lumber ad from design/reference-ui.html (`adHTML`). */
import type { SponsorPlacement } from '@/lib/types'

import { LUMBER_URL } from './copy'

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
    url: LUMBER_URL,
    placements: ['home', 'listing', 'event-sidebar'],
    active: true,
    startDate: null,
    endDate: null,
  },
]
