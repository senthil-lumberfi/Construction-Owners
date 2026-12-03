/**
 * Default wording from design/reference-ui.html for text editors can change in
 * Payload (Home settings, SEO defaults → Planning guide). Used as the field
 * defaults and as the fallback when a field is left empty. Client-safe.
 */

export const HOME_COPY = {
  hero: {
    title: 'Find the construction events worth the trip',
    /** `{count}` is replaced by the number of published events. */
    lede: '{count} trade shows, conventions and association meetings across the US and Canada in 2027, picked for the people who run construction companies.',
    searchPlaceholder: 'Search events, cities or associations',
  },
  featured: {
    kicker: 'Featured events',
    title: 'See what’s happening at these events',
    /** Used when at least one featured event is a media partner. */
    partnerSubtitle:
      'Our team is on the floor at these events with news, on-site interviews and photos.',
    subtitle: 'Hand-picked events worth the trip.',
  },
  sections: {
    top10Title: 'Top 10 must-attend events of 2027',
    top10Subtitle: 'Where you’ll find the most construction owners and senior leaders.',
    segmentsTitle: 'Explore by segment',
    segmentsSubtitle: 'Find the events built for your trade.',
    upcomingTitle: 'Coming up next',
    upcomingSubtitle: 'The first events on the 2027 calendar.',
    statesTitle: 'Explore by state and province',
    statesSubtitle: 'Plan around the places you can reach.',
    monthsTitle: 'Explore by month',
  },
}

export type HomeCopy = typeof HOME_COPY

/** HTML `downloadGuide`. */
export const PLANNING_GUIDE_COPY = {
  kicker: 'Construction Owners · 2027 event planning guide',
  beforeYouGo: [
    'Register early and check for owner or member pricing.',
    'Book your hotel inside the official room block.',
    'List the 5–10 people or exhibitors you want to meet and request time before the show.',
    'Block time after each day to write down follow-ups.',
  ],
  partnerNote:
    'Construction Owners is the official media partner. Find news, interviews and photos on the event page.',
}

export type PlanningGuideCopy = typeof PLANNING_GUIDE_COPY

/** HTML `FOOT_STATES`: footer state links, in this order. Region codes. */
export const FOOTER_STATE_CODES = ['NV', 'TX', 'FL', 'ON', 'LA', 'CA', 'IL', 'BC', 'IN']

/** HTML `CITY_TIPS`: only Las Vegas has a tip. */
export const CITY_TIPS: Record<string, string> = {
  'Las Vegas': 'Book hotels early: room blocks near the big venues fill first.',
}

/** HTML `LUMBER_URL`. */
export const LUMBER_URL = 'https://www.lumberfi.com/'

/** HTML home `<meta name="description">`. */
export const HOME_META_DESCRIPTION =
  'Discover 2027 construction trade shows, conventions and association meetings across the US and Canada, picked for the people who run construction companies.'

/** Guides that show big rank numbers (HTML `GUIDES[].ranked`). */
export const RANKED_GUIDES = ['must-attend-2027', 'data-center-contractors', 'union-contractors']

/** Featured on the homepage (HTML: events with `co:"partner"`). */
export const FEATURED_EVENTS = ['src-convention']
