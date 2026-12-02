/**
 * `GUIDES` and `TOP10` from design/reference-ui.html. Order = footer order.
 * `must-attend-2027` is the homepage top 10 (spec §5).
 */
import type { ReferenceGuide } from './types'

export const TOP10 = [
  'world-of-concrete',
  'cfma-annual-conference',
  'agc-convention',
  'international-roofing-expo',
  'neca-convention',
  'abc-convention',
  'nahb-ibs',
  'ahr-expo',
  'utility-expo',
  'mcaa27',
]

export const HOMEPAGE_TOP10_GUIDE = 'must-attend-2027'

export const GUIDES: ReferenceGuide[] = [
  {
    key: 'must-attend-2027',
    title: 'The 10 must-attend construction events of 2027',
    link: 'Top 10 must-attend construction events 2027',
    tag: 'Top 10 must-attend construction events',
    ranked: true,
    intro:
      'Our editors’ shortlist: the events where you’ll find the most construction owners and senior leaders per square foot of show floor.',
    ids: TOP10,
  },
  {
    key: 'data-center-contractors',
    title: 'Top 10 construction events for data center contractors in 2027',
    link: 'Top 10 events for data center contractors 2027',
    tag: 'Top 10 events for data center contractors',
    ranked: true,
    intro:
      'Data center work runs on electrical, mechanical, controls and fire protection. These are the 2027 events where the MEP contractors building mission-critical facilities meet, learn and hire.',
    ids: [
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
    ],
  },
  {
    key: 'union-contractors',
    title: '2027 construction events for union contractors',
    link: 'Events for union contractors 2027',
    tag: 'Events for union contractors',
    ranked: true,
    intro:
      'Conventions and conferences where the audience is mostly signatory contractors: union MEP, electrical, sheet metal and pipeline firms.',
    ids: ['mep-innovation', 'mcaa27', 'neca-now', 'neca-convention', 'smacna-convention'],
  },
  {
    key: 'merit-shop-contractors',
    title: '2027 construction events for merit-shop contractors',
    link: 'Events for merit-shop contractors 2027',
    tag: 'Events for merit-shop contractors',
    intro:
      'Events with a strong open-shop audience, from the ABC Convention to trade shows for painting, fencing and service contractors.',
    ids: [
      'mcaa-mason-convention',
      'src-convention',
      'world-of-concrete',
      'ahr-expo',
      'nahb-ibs',
      'pca-expo',
      'wwett',
      'fencetech',
      'abc-convention',
      'acca-conference',
      'agc-convention',
      'cfma-annual-conference',
      'agc-cfma-financial',
    ],
  },
  {
    key: 'finance-payroll',
    title: 'Construction finance and payroll conferences in 2027',
    link: 'Construction finance and payroll conferences 2027',
    tag: 'Construction finance and payroll conferences',
    intro:
      'The conferences where construction CFOs, controllers and payroll managers go, plus the ERP user summits most contractors run on.',
    ids: [
      'acumatica-summit',
      'sage-future',
      'payroll-congress',
      'cfma-annual-conference',
      'payroll-university',
      'agc-cfma-financial',
    ],
  },
  {
    key: 'canada',
    title: 'Construction events in Canada, 2027',
    link: 'Construction events in Canada 2027',
    tag: 'Construction events in Canada',
    intro: 'National and regional construction shows across Ontario, British Columbia and Alberta.',
    ids: [
      'canadian-roofing-expo',
      'buildex-vancouver',
      'canadian-concrete-expo',
      'cca-annual-conference',
      'alberta-equipment-expo',
      'payroll-university',
    ],
  },
  {
    key: 'trade-shows',
    title: 'The biggest construction trade shows of 2027',
    link: 'Biggest construction trade shows 2027',
    tag: 'Biggest construction trade shows',
    intro:
      'Large expo floors where you can see equipment, software and suppliers for your trade in one trip.',
    ids: [
      'canadian-roofing-expo',
      'world-of-concrete',
      'ahr-expo',
      'nahb-ibs',
      'tise',
      'canadian-concrete-expo',
      'international-roofing-expo',
      'wwett',
      'world-of-asphalt',
      'coverings',
      'utility-expo',
      'neca-convention',
      'glassbuild-america',
      're-plus',
    ],
  },
]
