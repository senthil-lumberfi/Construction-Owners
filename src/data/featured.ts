/**
 * `FEATURED` (media partner hub content, keyed by event id) copied from design/reference-ui.html. Do not edit by hand to change
 * content in production: from Phase 2 this is seed data only (src/seed).
 */
import type { ReferenceFeatured } from './types'

export const FEATURED: Record<string, ReferenceFeatured> = {
  'src-convention': {
    blurb:
      'Construction Owners is the official media partner of SRC Convention 2027. Follow along for daily news, on-site interviews with roofing and restoration owners, and photos from the floor in Irving.',
    news: [
      {
        d: '2026-11-18',
        tag: 'Announcement',
        t: 'Construction Owners named official media partner for SRC Convention 2027',
        x: 'Our editors will cover SRC from the floor in Irving, with daily news, owner interviews and photo coverage across both show days.',
        url: '',
      },
      {
        d: '2026-11-24',
        tag: 'Preview',
        t: 'What roofing and restoration owners are watching heading into SRC 2027',
        x: 'Labor, storm-season cash flow and insurance work top the list for the owners we spoke to ahead of the show.',
        url: '',
      },
      {
        d: '2026-11-27',
        tag: 'Planning guide',
        t: 'Two days in Irving: how owners are planning their time at SRC',
        x: 'Sessions, expo hours and where to grab a meeting, built for owners and executives making the trip.',
        url: '',
      },
      {
        d: '2026-11-30',
        tag: 'Expo',
        t: 'The tools on the SRC expo floor worth a closer look this year',
        x: 'From aerial measurement to crew scheduling and back-office software, what we plan to check out between sessions.',
        url: '',
      },
      {
        d: '2026-12-01',
        tag: 'Industry',
        t: 'Restoration contractors brace for another busy storm season',
        x: 'Owners say the companies that staff up early, and keep payroll clean across states, are winning the work.',
        url: '',
      },
    ],
    floor: [
      {
        t: 'Why owners make the trip to SRC',
        who: 'Roofing company owner',
        dur: '4:12',
        embed: '',
        thumb: '',
      },
      {
        t: 'Running crews through storm season',
        who: 'Restoration contractor, Texas',
        dur: '6:05',
        embed: '',
        thumb: '',
      },
      {
        t: 'Hiring and keeping good field leaders',
        who: 'Operations VP, roofing contractor',
        dur: '5:30',
        embed: '',
        thumb: '',
      },
      {
        t: 'What finance leaders want from the back office',
        who: 'CFO, multi-state roofing firm',
        dur: '3:48',
        embed: '',
        thumb: '',
      },
      {
        t: 'Walking the expo: estimating, inspection and crew tech',
        who: 'Construction Owners editor',
        dur: '2:55',
        embed: '',
        thumb: '',
      },
      {
        t: 'Takeaways from the SRC floor',
        who: 'Construction Owners editorial team',
        dur: '7:20',
        embed: '',
        thumb: '',
      },
    ],
    gallery: [
      {
        cap: 'Opening general session',
        size: 'w',
        src: '',
      },
      {
        cap: 'Expo floor on day one',
        size: 't',
        src: '',
      },
      {
        cap: 'Owners roundtable',
        size: '',
        src: '',
      },
      {
        cap: 'Live product demos',
        size: '',
        src: '',
      },
      {
        cap: 'Construction Owners interview set',
        size: '',
        src: '',
      },
      {
        cap: 'Networking reception',
        size: 't',
        src: '',
      },
      {
        cap: 'Education sessions',
        size: '',
        src: '',
      },
      {
        cap: 'Exhibitor booths',
        size: 'w',
        src: '',
      },
      {
        cap: 'Closing night',
        size: '',
        src: '',
      },
    ],
  },
}
