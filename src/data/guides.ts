/**
 * `GUIDES` and `TOP10` from the original live site (`TOP10` matches design/reference-ui.html). Order = footer order.
 * A guide lists its pinned events (in order) when it has any; otherwise every event
 * that matches its filter, by date. `must-attend-2027` is the homepage top 10.
 */
import type { ReferenceGuide } from './types'

export const HOMEPAGE_TOP10_GUIDE = 'must-attend-2027'

export const GUIDES: ReferenceGuide[] = [
  {
    key: 'must-attend-2027',
    title: 'The 10 must-attend construction events of 2027',
    link: 'Top 10 must-attend construction events 2027',
    tag: 'Top 10 must-attend construction events',
    intro:
      'Our editors’ shortlist: the events where you’ll find the most construction owners and senior leaders per square foot of show floor.',
    // HTML `TOP10` order. Rows show each event's audience, as in the design.
    pinned: [
      { id: 'world-of-concrete' },
      { id: 'cfma-annual-conference' },
      { id: 'agc-convention' },
      { id: 'international-roofing-expo' },
      { id: 'neca-convention' },
      { id: 'abc-convention' },
      { id: 'nahb-ibs' },
      { id: 'ahr-expo' },
      { id: 'utility-expo' },
      { id: 'mcaa27' },
    ],
  },
  {
    key: 'data-center-contractors',
    title: 'Top 10 construction events for data center contractors in 2027',
    link: 'Top 10 events for data center contractors 2027',
    tag: 'Top 10 events for data center contractors',
    intro:
      'Data center work runs on electrical, mechanical, controls and fire protection. These are the 2027 events where the MEP contractors building mission-critical facilities meet, learn and hire.',
    pinned: [
      'neca-convention',
      'mep-innovation',
      'ahr-expo',
      'mcaa27',
      'smacna-convention',
      'nfpa-conference',
      'nfsa-seminar',
      'acca-conference',
      'neca-now',
      're-plus',
    ].map((id) => ({ id })),
  },
  {
    key: 'union-contractors',
    title: '2027 construction events for union contractors',
    link: 'Events for union contractors 2027',
    tag: 'Events for union contractors',
    intro:
      'Conventions and conferences where the audience is mostly signatory contractors: union MEP, electrical, sheet metal and pipeline firms.',
    filter: { labor: 'union' },
  },
  {
    key: 'merit-shop-contractors',
    title: '2027 construction events for merit-shop contractors',
    link: 'Events for merit-shop contractors 2027',
    tag: 'Events for merit-shop contractors',
    intro:
      'Events with a strong open-shop audience, from the ABC Convention to trade shows for painting, fencing and service contractors.',
    filter: { labor: 'merit-shop' },
  },
  {
    key: 'finance-payroll',
    title: 'Construction finance and payroll conferences in 2027',
    link: 'Construction finance and payroll conferences 2027',
    tag: 'Construction finance and payroll conferences',
    intro:
      'The conferences where construction CFOs, controllers and payroll managers go, plus the ERP user summits most contractors run on.',
    filter: { segments: ['finance'] },
  },
  {
    key: 'canada',
    title: 'Construction events in Canada, 2027',
    link: 'Construction events in Canada 2027',
    tag: 'Construction events in Canada',
    intro: 'National and regional construction shows across Ontario, British Columbia and Alberta.',
    filter: { countries: ['CA'] },
  },
  {
    key: 'trade-shows',
    title: 'The biggest construction trade shows of 2027',
    link: 'Biggest construction trade shows 2027',
    tag: 'Biggest construction trade shows',
    intro:
      'Large expo floors where you can see equipment, software and suppliers for your trade in one trip.',
    filter: { largeExpoOnly: true, formatContains: 'trade show' },
  },
]
