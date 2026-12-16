/**
 * Admin help text: plain-English labels, descriptions, placeholders and option
 * labels for every field editors see, in one place. Applied by the `adminHelp`
 * plugin after the SEO and redirects plugins, so it also covers the fields and
 * tabs they add. Labels only: nothing here changes the database schema.
 *
 * Keys are field paths through named fields (rows and unnamed tabs are skipped),
 * e.g. `news.title` or `meta.canonicalURL`. `tabs` is keyed by the position of the
 * tab in the top-level tabs field.
 */
import type { Config, Field, Tab } from 'payload'

import { AVAILABLE_IN_HELP, SHOW_ON_HELP } from './collections/localize'
import { COUNTRIES } from './lib/locales'

export interface FieldHelp {
  label?: string
  description?: string
  placeholder?: string
  /** Option value → label (labels only; values stay the same). */
  options?: Record<string, string>
}

export interface EntityHelp {
  description: string
  tabs?: Record<number, { label?: string; description: string }>
  fields: Record<string, FieldHelp>
}

const DRAFT_NOTE = '“Save draft” keeps changes private; “Publish” puts them live on the site.'
const NOTIFY_NOTE =
  'On a published event, publishing a change here emails attendees and alert subscribers unless “Notify attendees” is unticked.'
const LEADS_NOTE =
  'Filled in automatically by the site, so there is nothing to type here. Contains personal data: don’t share or export it outside the team.'

/** URL slug help, per public path. */
const slug = (path: string, from: string, example: string): FieldHelp => ({
  label: 'URL slug',
  description: `The last part of the page address: ${path}<slug>. On a new item it fills in from the ${from} as you type. Select “Edit” to type your own, or “Use name” to fill it from the ${from} again. Lowercase letters, numbers and hyphens only: accents are removed and “&” becomes “and”. Left empty, it’s created from the ${from} when you save. If another item already uses it, -2, -3 and so on is added. Changing it on a published page adds a 301 redirect from the old address, so old links keep working. In Canada it follows the US slug (“Inherited from US”) until you edit it there.`,
  placeholder: example,
})

/** "Available in" (which country sites show the item). */
const availableIn: Record<string, FieldHelp> = {
  availableIn: { label: 'Available in', description: AVAILABLE_IN_HELP },
}

/** Per-country "Show on" switches for a template's optional sections. */
const showOn = (sections: Record<string, string>): Record<string, FieldHelp> => {
  const out: Record<string, FieldHelp> = {
    showOn: { label: 'Show sections on', description: SHOW_ON_HELP },
  }
  for (const [name, where] of Object.entries(sections)) {
    out[`showOn.${name}`] = { description: `${where} Untick a country to hide it on that site.` }
    for (const c of COUNTRIES)
      out[`showOn.${name}.${c.code}`] = { description: `Show it on the ${c.label} site.` }
  }
  return out
}

const SEO_TAB = {
  label: 'SEO',
  description:
    'How this page appears in Google and in link previews on social media. Everything here is optional.',
}

/**
 * Canada SEO note for the text that matters most in search. The two sites tell
 * Google they're the same page for the US and Canada (hreflang), so identical text
 * is safe, but Canada-specific text ranks better in Canada.
 */
const CANADA_SEO_NOTE =
  'Canada: for better Google results, write Canada-specific text here (left as is, the Canada page uses the US text).'

/** The SEO group: the plugin's title/description/image inputs don't show field descriptions. */
const seoGroup = (autoTitle: string, autoDescription: string): FieldHelp => ({
  label: 'Search and sharing',
  description: `Meta title: aim for about 60 characters. Leave it empty to use the auto title “${autoTitle} | Construction Owners Events”. Meta description: aim for about 155 characters. Leave it empty to use ${autoDescription}. Image: the picture shown in link previews (1200×630 works best); without one, the site makes a preview card with the page title. “Auto-generate” fills in the automatic text so you can edit it. ${CANADA_SEO_NOTE}`,
})

const seoExtras: Record<string, FieldHelp> = {
  'meta.canonicalURL': {
    label: 'Canonical URL',
    description:
      'Advanced. The address search engines should treat as the original version of this page. Leave empty to use this page’s own address, which is right for almost every page (it also links the US and Canada versions for Google; a custom address turns that off for this page).',
    placeholder: 'https://events.example.com/events/world-of-concrete',
  },
  'meta.noindex': {
    label: 'Hide from search engines (noindex)',
    description:
      'Tick to ask Google and other search engines not to list this page. It is also left out of the sitemap. Visitors can still open the page.',
  },
  'meta.includeInSitemap': {
    label: 'Include in sitemap',
    description:
      'Untick to leave this page out of /sitemap.xml, the list of pages sent to search engines. Pages hidden from search engines are always left out.',
  },
}

/** Help for one automatic footer column of "Navigation & footer". */
function autoColumnHelp(
  key: string,
  heading: string,
  items: string,
  sortNote: string,
): Record<string, FieldHelp> {
  const p = `autoColumns.${key}`
  return {
    [p]: {
      label: `“${heading}” column`,
      description: `The footer column listing ${items}, filled automatically.`,
    },
    [`${p}.show`]: {
      label: 'Show column',
      description: 'Untick to hide the whole column on this site.',
    },
    [`${p}.heading`]: {
      label: 'Heading',
      description: `Shows on: the bold line at the top of the column. Leave empty to use “${heading}”.`,
      placeholder: heading,
    },
    [`${p}.maxItems`]: {
      label: 'Max items',
      description: 'The most links the column shows. Leave empty to show them all.',
    },
    [`${p}.sort`]: {
      label: 'Sort',
      description: `The order after any “Always show first” items. ${sortNote} A–Z: by name.`,
    },
    [`${p}.pin`]: {
      label: 'Always show first',
      description: `Optional. These ${items} come first, in this order (drag to reorder); the rest follow in the order above. One without published events is skipped.`,
    },
    [`${p}.hide`]: {
      label: 'Hide from footer',
      description: `Optional. These ${items} are never listed in the column. Everything else, including new ones, is listed automatically.`,
    },
  }
}

/** Help for a "Run an event" card's button: label, action, link or HubSpot form. */
function runEventButtonHelp(
  card: 'list' | 'partner',
  example: string,
  optional: boolean,
): Record<string, FieldHelp> {
  const p = `runEvent.${card}`
  const opt = optional ? 'Optional. ' : ''
  const form = card === 'list' ? '“Submit your event”' : '“Media partner”'
  return {
    [`${p}.buttonLabel`]: {
      label: 'Button label',
      description: `${opt}The text of the button. With no link (or with “HubSpot form (popup)” and no IDs below), the button opens the ${form} form from Site settings → HubSpot forms in a popup. The button is hidden when there’s nothing to open.`,
      placeholder: example,
    },
    [`${p}.action`]: {
      label: 'Action',
      description:
        'What the button does. Link: opens a web address (other websites in a new tab). HubSpot form (popup): opens a HubSpot form in a popup on this page; HubSpot’s script loads only when a visitor clicks.',
      options: { link: 'Link', hubspot: 'HubSpot form (popup)' },
    },
    [`${p}.url`]: {
      label: 'Button link',
      description: `${opt}Where the button goes: a full link starting with https://, or a page on this site starting with / (/ca is added on the Canada site). Leave empty to open the ${form} HubSpot form in a popup instead (Site settings → HubSpot forms); with no form there, the button is hidden.`,
      placeholder: 'https://',
    },
    [`${p}.hubspotPortalId`]: {
      label: 'HubSpot Portal ID',
      description:
        'The HubSpot account number: the “portalId” in the form’s embed code (HubSpot: Marketing → Forms → the form → Share → Embed code). Numbers only. Leave both IDs empty to use the form from Site settings → HubSpot forms (no form there: no button).',
      placeholder: '1234567',
    },
    [`${p}.hubspotFormId`]: {
      label: 'HubSpot Form ID',
      description:
        'The “formId” in the same embed code, like 1a2b3c4d-1234-5678-9abc-1234567890ab. Needed together with the Portal ID.',
      placeholder: '1a2b3c4d-1234-5678-9abc-1234567890ab',
    },
    [`${p}.hubspotRegion`]: {
      label: 'HubSpot region',
      description:
        'The “region” in the embed code. na1 for most US accounts (the default); eu1 for accounts hosted in the EU.',
    },
  }
}

export const COLLECTION_HELP: Record<string, EntityHelp> = {
  events: {
    description: `Every event listed on the site: its page, cards, calendar entry and emails. ${DRAFT_NOTE} Publishing a change to the dates, “Dates confirmed”, venue, city or status emails attendees (see “Notify attendees” in the sidebar).`,
    tabs: {
      0: {
        description:
          'The event’s facts: name, dates, place, segment and the “At a glance” details.',
      },
      1: {
        description:
          'News, videos and photos for the event’s media hub. This tab only appears when “Media partner type” is “Media partner”.',
      },
      2: {
        label: 'Sections by country',
        description:
          'Which country site shows each optional section of this event’s page. Media hub sections only appear here for media partners.',
      },
      3: SEO_TAB,
    },
    fields: {
      ...availableIn,
      ...showOn({
        hubTiles: 'The media hub tiles near the top of a media partner’s event page.',
        news: 'The “News and updates” section on a media partner’s event page.',
        videos: 'The “From the floor” videos on a media partner’s event page.',
        gallery: 'The photo gallery on a media partner’s event page.',
        banner: 'The sponsored banner on this event’s page.',
        related: 'The “Related events” cards at the bottom of this event’s page.',
      }),
      name: {
        label: 'Event name',
        description:
          'Required. The event’s official name, with the year if the organizer uses it. Shows on: the event page heading, event cards, the calendar and emails.',
        placeholder: 'World of Concrete 2027',
      },
      startDate: {
        label: 'Start date',
        description: `First day of the event. Shows on: the event page, event cards, the calendar and month pages. Reminder emails go out 14 and 2 days before. Leave both dates empty while they’re to be announced: the site then shows “Dates to be announced” and the Timing note, lists the event after the dated ones, and leaves it out of the calendar, month pages, reminder emails, calendar downloads and search-engine event data until dates are set. ${NOTIFY_NOTE}`,
      },
      endDate: {
        label: 'End date',
        description: `Last day of the event (the same as the start date for a one-day event). Needed whenever there’s a start date. Shows on: the event page, event cards and the calendar. ${NOTIFY_NOTE}`,
      },
      timingNote: {
        label: 'Timing note',
        description:
          'Only used while both dates are empty (this field hides once dates are set). A short note on when the event is expected, e.g. “Spring 2027” or “October”. Shows on: under “Dates to be announced” on the event page, and on event cards. Leave empty to show just “Dates to be announced”.',
        placeholder: 'Spring 2027',
      },
      status: {
        label: 'Event status',
        description: `Required. Scheduled: listed normally. Cancelled: shows a red “Cancelled” tag on the event page and cards, and stops reminder emails. ${NOTIFY_NOTE}`,
        options: { scheduled: 'Scheduled', cancelled: 'Cancelled' },
      },
      datesConfirmed: {
        label: 'Dates confirmed',
        description:
          'Tick once the organizer has confirmed the dates. Unticked shows a “Dates to confirm” tag and note, and no reminder emails are sent. Shows on: the event page, event cards and the calendar. Ticking it on a published event emails attendees that the dates are confirmed.',
      },
      city: {
        label: 'City',
        description: `The host city, picked from the Cities list (add a new city there first). Shows on: the location line on the event page and cards, and lists the event on that city’s page. Leave empty while it’s to be announced: the location line then shows the state or province, or “Location to be announced”. ${NOTIFY_NOTE}`,
      },
      region: {
        label: 'State or province',
        description:
          'Must match the city’s state or province. Shows on: after the city name, e.g. “Las Vegas, NV”, and lists the event on that state’s page. It also sets the event’s country (US or Canada) for guides. Leave empty while it’s to be announced.',
      },
      venue: {
        label: 'Venue',
        description: `The venue name, plus the hall if useful. Shows on: the location line on the event page. Leave empty to hide this on the site. The city and state still show. ${NOTIFY_NOTE}`,
        placeholder: 'Las Vegas Convention Center',
      },
      segments: {
        label: 'Segments',
        description:
          'Required. The trade segments this event is for, main one first (drag to reorder). The first one is the main segment: it sets the event’s colour, icon and segment tag, its calendar row and “More … events” on the event page. The event is listed on the page of every segment here, and segment filters and guides match any of them.',
      },
      eventType: {
        label: 'Event type',
        description:
          'What kind of event it is, picked from Content → Event types (or add a new one from here). Shows on: the tag under the event name, event cards and the “At a glance” table. Guides can filter on words in it, e.g. “trade show”. Leave empty to hide this on the site.',
      },
      tradeFocus: {
        label: 'Trade focus',
        description:
          'Short trade focus, e.g. “HVACR” or “Roofing and exteriors”. Shows on: the event page “At a glance” table. Leave empty to hide this on the site.',
        placeholder: 'Concrete and masonry',
      },
      audience: {
        label: 'Who you’ll meet',
        description:
          'One or two sentences on who attends, without a full stop at the end (the site adds it). Leave empty to hide this on the site. Shows on: the event page “Who you’ll meet” section, and guide lists (when there’s no “Why it made the list”).',
        placeholder: 'Commercial concrete contractors, producers and equipment buyers',
      },
      exhibitFloor: {
        label: 'Exhibit floor',
        description:
          'Size of the exhibit hall. Leave empty to hide this on the site. Shows on: the event page “At a glance” table. Guides with “Large exhibit floors only” include events whose text mentions “large” or “exhibitors”.',
        placeholder: 'Very large (1,500+ exhibitors)',
      },
      laborModel: {
        label: 'Labor model',
        description:
          'Union, merit shop or both. Shows on: the event page “At a glance” table. Leave empty (or type “n/a”) to hide the row. Guide filters look for the words “union” and “merit”.',
        placeholder: 'Union and merit shop',
      },
      organizer: {
        label: 'Organizer',
        description:
          'The company or association running the event. Leave empty to hide this on the site. Shows on: the event page under the location and in search-engine data. Visitors can search by it.',
        placeholder: 'Informa Markets',
      },
      expectedAttendance: {
        label: 'Expected attendance',
        description:
          'From the organizer, e.g. “12,000+ attendees”. Shows on: the event page sidebar, in the “Who’s going” box (shown even when no one has said they’re going yet). Use the organizer’s own figure and wording. Leave empty to hide this on the site.',
        placeholder: '12,000+ attendees',
      },
      websiteUrl: {
        label: 'Official website',
        description:
          'The organizer’s event website, starting with https://. Shows on: the “Official site” button on the event page and in emails. Leave empty to hide this on the site.',
        placeholder: 'https://www.worldofconcrete.com',
      },
      coverageUrl: {
        label: 'Our coverage URL',
        description:
          'Link to Construction Owners’ coverage of this event. Only used when “Media partner type” is “Coverage”: the event page button then reads “Read our coverage” and links here. Shows on: the event page. Leave empty to hide this on the site.',
        placeholder: 'https://example.com/news/world-of-concrete-2027-recap',
      },
      about: {
        label: 'About the event',
        description:
          'Two to four sentences describing the event. Leave empty to hide this on the site. Shows on: the event page “About the event” section. It’s also the search-engine description when the SEO description is empty. ' +
          CANADA_SEO_NOTE,
        placeholder:
          'The largest annual gathering for commercial concrete and masonry contractors, with three days of exhibits and education sessions.',
      },
      image: {
        label: 'Share image',
        description:
          'Optional picture for link previews on social media and in search results (1200×630 works best). Shows on: link previews only, not on the event page. Leave empty to use an automatic poster with the dates and city.',
      },
      hubBlurb: {
        label: 'Hub intro',
        description:
          'A short introduction to the media hub. Shows on: this event’s card in the homepage “Featured events” section, instead of “About the event”. Leave empty to hide this on the site.',
      },
      news: {
        label: 'News and updates',
        description:
          'Posts for the media hub’s news feed. Shows on: the event page media hub, newest first. Leave empty to hide this on the site. The section, its tab and its homepage tile are hidden when there are no posts.',
      },
      'news.date': {
        label: 'Date',
        description: 'Required. The post date. Shows on: next to the tag on the post.',
        placeholder: 'Jan 5',
      },
      'news.tag': {
        label: 'Tag',
        description: 'Required. A short label above the headline. Shows on: the post.',
        placeholder: 'Show news',
      },
      'news.title': {
        label: 'Headline',
        description: 'Required. Shows on: the post, in bold.',
        placeholder: 'Registration opens for World of Concrete 2027',
      },
      'news.excerpt': {
        label: 'Summary',
        description: 'Required. One or two sentences. Shows on: under the headline.',
      },
      'news.url': {
        label: 'Link',
        description:
          'Optional link to the full article; opens in a new tab. Leave empty and the post isn’t clickable.',
        placeholder: 'https://example.com/news/registration-opens',
      },
      videos: {
        label: 'Videos (From the floor)',
        description:
          'Interviews and clips from the show floor. Shows on: the media hub “From the floor” section. Only videos with a Video URL are shown. Leave empty to hide this on the site.',
      },
      'videos.title': {
        label: 'Video title',
        description: 'Required. Shows on: under the video.',
        placeholder: 'What’s new in decorative concrete',
      },
      'videos.who': {
        label: 'Speaker',
        description: 'Required. Who is speaking. Shows on: under the video title.',
        placeholder: 'Jane Smith, CEO, Acme Concrete',
      },
      'videos.duration': {
        label: 'Length',
        description: 'Required. Running time. Shows on: the corner of the video thumbnail.',
        placeholder: '4:32',
      },
      'videos.embedUrl': {
        label: 'Video URL',
        description:
          'Paste a YouTube link. Thumbnail is fetched automatically; upload one only to override it. Leave empty to hide. (Vimeo links and .mp4 file addresses also work.)',
        placeholder: 'https://www.youtube.com/watch?v=VIDEO_ID',
      },
      'videos.thumbnail': {
        label: 'Thumbnail',
        description:
          'Optional. Replaces the thumbnail fetched from YouTube. 16:9, at least 1280×720 px; it fills the card and is cropped to fit, so set its focal point in Media. Shows on: the video card. Leave empty to use YouTube’s thumbnail (other videos show a plain illustrated background).',
      },
      gallery: {
        label: 'Photo gallery',
        description:
          'Use Bulk add photos to upload many at once. Best: 3:2 landscape, at least 1800×1200, JPG/WebP. Tick Highlight for the photos you want shown big.',
      },
      'gallery.caption': {
        label: 'Caption',
        description:
          'Optional. Shows on: under the photo and in the larger view. Leave empty for no caption.',
        placeholder: 'Opening morning in the Central Hall',
      },
      'gallery.image': {
        label: 'Photo',
        description:
          'The photo itself, in the gallery aspect ratio (3:2 recommended, at least 1800×1200 px). Tiles are cropped to fit, so set its focal point in Media. Shows on: the gallery grid. Leave empty to hide this on the site. A photo without a file isn’t shown.',
      },
      'gallery.highlight': {
        label: 'Highlight',
        description: 'Show this photo large in the gallery.',
      },
      meta: seoGroup('{Event name}', 'the start of “About the event”'),
      ...seoExtras,
      slug: slug('/events/', 'event name', 'world-of-concrete'),
      partnerType: {
        label: 'Media partner type',
        description:
          'Required. None: a normal listing. Media partner: shows the “Construction Owners media partner” tag, the media hub (news, videos, photos), a “Media partner” row in “At a glance” and a ring on the calendar. Coverage: the event page button becomes “Read our coverage” and links to “Our coverage URL”.',
        options: {
          none: 'None',
          partner: 'Media partner (hub, tag, calendar ring)',
          coverage: 'Coverage (“Read our coverage” button)',
        },
      },
      featured: {
        label: 'Featured on homepage',
        description:
          'Shows this event in the “Featured events” section on the homepage. Turn off to remove it. Works for any event; media partner events also show their news, video and photo hub tiles.',
      },
      featuredOrder: {
        label: 'Featured order',
        description: 'Lower numbers show first. Leave empty to sort by date.',
        placeholder: '1',
      },
      eventGuide: {
        label: 'Event guide',
        description:
          'The guide button in “Planning to attend?” on the event page. Visitors give their name, company and role first (counted in Insights), then the guide opens in a new tab. Fill in a file or a link; with neither, the button is hidden. To edit Canada, switch the locale at the top: each field shows the US value (“Inherited from US”) until you change it there.',
      },
      'eventGuide.file': {
        label: 'Guide file',
        description:
          'Optional. A PDF uploaded to the media library. Used instead of the link when both are filled in. Only PDF files can be picked here.',
      },
      'eventGuide.url': {
        label: 'Guide link',
        description:
          'Optional. For a guide hosted elsewhere: a full web address starting with https://. Ignored when a guide file is uploaded.',
        placeholder: 'https://example.com/event-guide.pdf',
      },
      'eventGuide.buttonLabel': {
        label: 'Button label',
        description: 'Optional. The text of the button. Leave empty for “View event guide”.',
        placeholder: 'View event guide',
      },
      notifyAttendees: {
        label: 'Notify attendees',
        description:
          'When ticked, publishing a change to the dates, “Dates confirmed”, venue, city or status emails everyone going and everyone with alerts on. Untick to publish one change without emailing; it ticks itself again after the save. Saving a draft never sends email.',
      },
      deleteAttendeeData: {
        label: 'Also delete RSVPs and subscriptions',
        description:
          'Admins only, and only used when deleting this event. An event with RSVPs or active email alerts can’t be deleted; usually you should unpublish it instead (or set its status to Cancelled to email attendees). To delete it anyway, tick this, save, then delete: its RSVPs, alert sign-ups and guide downloads are deleted too, and it’s removed from guide pinned lists. The email log and RSVP cancellations keep their history. Nobody is emailed.',
      },
    },
  },

  guides: {
    description:
      'Curated event lists, such as “The 10 must-attend construction events of 2027”. Each guide has its own page at /guides/<slug> and can appear in the footer and the homepage Top 10. Changes go live when you save.',
    tabs: {
      0: { label: 'Content', description: 'The guide’s title, intro and which events it lists.' },
      1: SEO_TAB,
    },
    fields: {
      ...availableIn,
      title: {
        label: 'Guide title',
        description:
          'Required. Shows on: the guide page heading and the homepage Top 10 (if ticked). Also the automatic SEO title.',
        placeholder: 'The 10 must-attend construction events of 2027',
      },
      linkLabel: {
        label: 'Footer link text',
        description:
          'Required. A short name for links. Shows on: the footer “Popular guides” list.',
        placeholder: 'Must-attend events 2027',
      },
      tag: {
        label: 'Event page chip',
        description:
          'Required. Short chip text. Shows on: the “Featured in” section of each event page in this guide.',
        placeholder: 'Top 10 of 2027',
      },
      intro: {
        label: 'Intro',
        description:
          'Required. One to three sentences introducing the list. Shows on: under the guide page heading. Also the search description when the SEO description is empty. ' +
          CANADA_SEO_NOTE,
        placeholder:
          'Our editors’ shortlist: the events where you’ll meet the most construction owners per square foot.',
      },
      filter: {
        label: 'Which events',
        description:
          'The guide lists every published event that matches all of these rules, in date order. Leave everything empty to include all events. Pinned events (below) replace these rules.',
      },
      'filter.segments': {
        label: 'Segments',
        description: 'Only events in these segments. Leave empty for every segment.',
      },
      'filter.countries': {
        label: 'Countries',
        description: 'Only events in these countries. Leave empty for both.',
        options: { US: 'United States', CA: 'Canada' },
      },
      'filter.regions': {
        label: 'States and provinces',
        description: 'Only events in these states or provinces. Leave empty for all.',
      },
      'filter.labor': {
        label: 'Labor model',
        description:
          'Required. Matches the words in each event’s “Labor model”. Union: mentions union but not merit shop. Merit shop: mentions merit.',
        options: { any: 'Any', union: 'Union only (not merit shop)', 'merit-shop': 'Merit shop' },
      },
      'filter.formatContains': {
        label: 'Event type contains',
        description:
          'Only events whose “Event type” includes this text. Leave empty for any event type.',
        placeholder: 'trade show',
      },
      'filter.largeExpoOnly': {
        label: 'Large exhibit floors only',
        description:
          'Tick to include only events whose “Exhibit floor” mentions “large” or “exhibitors”.',
      },
      pinned: {
        label: 'Pinned events',
        description:
          'Optional. When you add events here, the guide lists exactly these, in this order, and ignores the rules above. Drafts and deleted events are skipped.',
      },
      'pinned.event': {
        label: 'Event',
        description: 'Required. A published event.',
      },
      'pinned.why': {
        label: 'Why it made the list',
        description:
          'One or two sentences. Shows on: under the event in the guide list. Leave empty to use the event’s “Who you’ll meet” text.',
        placeholder: 'The biggest single gathering of concrete contractors in North America.',
      },
      meta: seoGroup('{Guide title}', 'the intro'),
      ...seoExtras,
      sortOrder: {
        label: 'Sort order',
        description: 'Lower numbers come first. Shows on: the order of guides in the footer.',
      },
      ranked: {
        label: 'Numbered list',
        description:
          'Tick to show big rank numbers (1, 2, 3…) and each event’s “why it made the list” text (or who you’ll meet). Unticked, the guide lists its events by date, grouped by month.',
      },
      isHomepageTop10: {
        label: 'Homepage Top 10',
        description:
          'Tick to feature this guide in the homepage Top 10 section. Only one guide can have it: ticking it here unticks the others.',
      },
      slug: slug('/guides/', 'guide title', 'must-attend-2027'),
    },
  },

  'site-pages': {
    description:
      'Pages of text with their own address, such as the privacy policy at /privacy-policy (and /ca/privacy-policy on the Canada site). ' +
      DRAFT_NOTE +
      ' A page shows on the site only once it’s published.',
    tabs: {
      0: { label: 'Content', description: 'The page’s title and text.' },
      1: SEO_TAB,
    },
    fields: {
      ...availableIn,
      title: {
        label: 'Page title',
        description:
          'Required. Shows on: the page heading, the browser tab, and the footer link of the privacy policy. Also the automatic SEO title.',
        placeholder: 'Privacy policy',
      },
      body: {
        label: 'Page text',
        description:
          'Headings, paragraphs, lists, quotes and links. Paste from a web page or a document and the formatting comes along; check the headings and links after pasting. In Canada it shows the US text until you change it there.',
      },
      slug: {
        ...slug('/', 'page title', 'privacy-policy'),
        description:
          'The page address: /<slug>, and /ca/<slug> on the Canada site. On a new page it fills in from the title as you type. Keep “privacy-policy” for the privacy policy: the footer, the forms and the emails link to the published page with that slug. Words other parts of the site already use (events, calendar…) can’t be used. In Canada it follows the US slug (“Inherited from US”) until you edit it there.',
      },
      meta: seoGroup('{Page title}', 'the default meta description from “SEO defaults”'),
      ...seoExtras,
    },
  },

  segments: {
    description:
      'Trade segments such as “Electrical & energy”. Each one has a page at /segments/<slug> and sets the colour and icon of its events. Changes go live when you save.',
    tabs: {
      0: { label: 'Content', description: 'The segment’s name, description, colour and icon.' },
      1: SEO_TAB,
    },
    fields: {
      ...availableIn,
      label: {
        label: 'Segment name',
        description:
          'Required. Shows on: segment tags on events, the Explore menu and tiles, filters and the segment page heading.',
        placeholder: 'Electrical & energy',
      },
      slug: slug('/segments/', 'segment name', 'electrical-and-energy'),
      description: {
        label: 'Description',
        description:
          'One sentence on who these events are for. Shows on: the segment page intro. Also its search description when the SEO description is empty. ' +
          CANADA_SEO_NOTE,
        placeholder:
          'Conventions and trade shows for electrical, low-voltage and solar contractors.',
      },
      color: {
        label: 'Colour',
        description:
          'Required. A 6-digit hex colour code. New segments (including ones an event import adds) start with a neutral grey, #6B7280: change it here. Shows on: the posters, tags and share images of events whose main segment this is.',
        placeholder: '#1F6FB2',
      },
      icon: {
        label: 'Icon',
        description:
          'Required. New segments start with the neutral “General” icon: pick a better one here. Shows on: event posters, share images and the Explore tiles.',
      },
      sortOrder: {
        label: 'Sort order',
        description:
          'Lower numbers come first. Shows on: the order of segments in menus, filters and the Explore tiles.',
      },
      lightBackground: {
        label: 'Light colour (use dark text)',
        description:
          'Tick for light colours such as electrical yellow, so text on posters and tiles is dark navy instead of white.',
      },
      showOnHomepage: {
        label: 'Show on homepage',
        description:
          'Tick to show this segment in the homepage “Explore by segment” tiles (only while it has published events). New segments start unticked. Its own page, filters and menus show it either way.',
      },
      meta: seoGroup('{Segment name} events in 2027', 'the segment description'),
      ...seoExtras,
    },
  },

  'event-types': {
    description:
      'Kinds of event, such as “Trade show” or “Conference”. Each event can link to one. Event imports reuse a type when its name matches (ignoring capitals, and “&” versus “and”), so keep one entry per type. Changes go live when you save.',
    fields: {
      name: {
        label: 'Event type',
        description:
          'Required. Shows on: the tag under the event name, event cards and the “At a glance” table. Guides can filter on words in it.',
        placeholder: 'Trade show',
      },
      slug: {
        label: 'Slug',
        description:
          'Filled in from the name when you save. Only used to tell types apart; there is no page for it.',
        placeholder: 'trade-show',
      },
    },
  },

  regions: {
    description:
      'US states and Canadian provinces. Each one with events has a page at /states/<slug>. Changes go live when you save.',
    tabs: {
      0: { label: 'Content', description: 'The name, abbreviation and country.' },
      1: SEO_TAB,
    },
    fields: {
      ...availableIn,
      name: {
        label: 'Name',
        description: 'Required. The full name. Shows on: the state page heading and the filters.',
        placeholder: 'Nevada',
      },
      code: {
        label: 'Abbreviation',
        description:
          'Required. The 2-letter postal code. Shows on: after city names across the site, e.g. “Las Vegas, NV”.',
        placeholder: 'NV',
      },
      country: {
        label: 'Country',
        description:
          'Required. Shows on: filters and location lines (Canadian events add “, Canada”).',
        options: { US: 'United States', CA: 'Canada' },
      },
      slug: slug('/states/', 'name', 'nevada'),
      meta: seoGroup(
        'Construction events in {Name}, 2027',
        'an automatic sentence with the number of events',
      ),
      ...seoExtras,
    },
  },

  cities: {
    description:
      'Host cities. Each city with events has a page at /cities/<slug>. Changes go live when you save.',
    tabs: {
      0: { label: 'Content', description: 'The city’s name, state and travel tip.' },
      1: SEO_TAB,
    },
    fields: {
      ...availableIn,
      name: {
        label: 'City name',
        description: 'Required. Shows on: event locations, the city page heading and the filters.',
        placeholder: 'Las Vegas',
      },
      slug: slug('/cities/', 'city name', 'las-vegas'),
      region: {
        label: 'State or province',
        description: 'Required. Shows on: after the city name, e.g. “Las Vegas, NV”.',
      },
      tip: {
        label: 'Travel tip',
        description:
          'One or two practical sentences for visitors. Shows on: the city page. Leave empty to hide this on the site.',
        placeholder: 'Book hotels early: rates jump during big conventions.',
      },
      meta: seoGroup(
        '{City name} construction events and trade shows, 2027',
        'an automatic sentence with the number of events',
      ),
      ...seoExtras,
    },
  },

  media: {
    description:
      'Images, videos and PDFs uploaded for share images, media hub photos, video thumbnails and event guide PDFs. Gallery photos: the gallery aspect ratio (SEO defaults; 3:2 recommended), at least 1800×1200 px, JPG/WebP under 3 MB. Set the focal point so the important part stays visible when cropped. Alt text is optional. Files are stored in Vercel Blob and anyone with the link can view them.',
    fields: {
      alt: {
        label: 'Alt text',
        description:
          'Optional. Describes the image for screen readers and search engines. If empty, the site uses the event or page name. Gallery photos without it are described as “Photo from {event name}”. Canada can leave it empty to use the US text.',
        placeholder: 'Crowd in the World of Concrete exhibit hall',
      },
    },
  },

  sponsors: {
    description:
      'The list of advertiser companies (name and website). Not shown on the site by itself — it’s used by Banners. Add a company here once, then create its ads in Banners.',
    fields: {
      name: {
        label: 'Sponsor name',
        description:
          'Required. The company name. Shows on: the admin only (sponsor lists and banners).',
        placeholder: 'Acme Lumber Co.',
      },
      url: {
        label: 'Website',
        description:
          'Optional. The company’s main website, for reference. Banners use their own Link URL.',
        placeholder: 'https://example.com',
      },
      banners: {
        label: 'Banners using this sponsor',
        description:
          'Read-only. Every banner linked to this company; select one to open it. To add or change an ad, go to Marketing → Banners.',
      },
    },
  },

  banners: {
    description:
      'The ads visitors see. The banner spots are fixed, where the design has its ad: All events, the segment, state, city, month and guide pages, and the event-page sidebar. Every active banner inside its dates rotates through all of them: each page load picks one at random for each spot, more often for a higher Weight, and never the same banner twice on one page. The homepage spot shows them only when Home settings → Homepage banner is set to “Site-wide banners” (or its custom banner is outside its dates and falls back to them). Untick Active to stop a banner.',
    fields: {
      ...availableIn,
      name: {
        label: 'Internal name',
        description: 'Required. For the admin only; never shown on the site.',
        placeholder: 'Lumber – spring 2027 – home',
      },
      sponsor: {
        label: 'Sponsor',
        description: 'Optional. The company this banner is for (Marketing → Sponsors). Admin only.',
      },
      kind: {
        label: 'Banner type',
        description:
          'Image banner: your own artwork. Text ad: the site’s cream ad card with logo text, headline, body and a button (no artwork needed).',
      },
      wideImage: {
        label: 'Wide image',
        description:
          'Required for image banners. Shows on: the full-width spots (All events, listing pages, and Home when it uses site-wide banners) on computers and tablets. The spot is the design’s ad box, 1132 × 127 px on a laptop: make the image 2264 × 254 px, JPG or WebP, under 500 KB. It fills the box and is cropped to fit, centred. On smaller laptops and tablets the box is taller, so the sides get cropped: keep the logo and message in the middle third, and clear of the top-right corner (the “Sponsored” label).',
      },
      sidebarImage: {
        label: 'Sidebar and phone image',
        description:
          'Optional. Shows on: the event-page sidebar (340 × 306 px) and every spot on phones (342 × 306 px on a typical phone), which are the same shape. Make it 684 × 612 px, JPG or WebP, under 500 KB; it is cropped to fit, centred. Without it, this banner skips those spots (text ads fit every spot automatically).',
      },
      alt: {
        label: 'Alt text',
        description:
          'Optional. Describes the image for screen readers and search engines. If empty, the site uses the event or page name. For a banner: what it says, e.g. “Lumber: payroll built for construction”; if empty, the image’s own alt text or the sponsor’s name is used.',
        placeholder: 'Lumber: payroll built for construction',
      },
      brand: {
        label: 'Brand',
        description:
          'Text ads. What shows on the left of the card: the logo text below, or a logo image.',
      },
      logo: {
        label: 'Logo image',
        description:
          'Text ads with “Logo image”. Required then. Shows on: the left of the card, at the size chosen under “Logo size”, never stretched or cropped. Use an SVG, or a PNG with a transparent background at least 560px wide. Its alt text is the logo text if typed, else the sponsor’s name.',
      },
      logoSize: {
        label: 'Logo size',
        description:
          'Text ads with “Logo image”. How big the logo shows, at most: Small 40px tall (160px wide), Medium 56px (220px), Large 72px (280px); wide logos reach the width limit first. Image size: the image’s own size in pixels (a 300 × 80 image shows 300 × 80), narrowed only to fit the card. Upload it at the size it should show; it looks less sharp on high-resolution screens than the other sizes.',
      },
      wordmark: {
        label: 'Logo text',
        description:
          'Text ads with “Logo text”. Short brand text on the left of the card (up to 14 characters). Leave empty to hide. With a logo image, it is the image’s alt text.',
        placeholder: 'Lumber',
      },
      headline: {
        label: 'Headline',
        description:
          'Required for text ads. Shows on: the card, in bold. Every spot keeps the design’s ad size, so keep it about as long as the example (30 characters); longer text is cut short with “…”.',
        placeholder: 'Payroll built for construction',
      },
      body: {
        label: 'Body',
        description:
          'Text ads. One or two sentences under the headline, about 160 characters like the Lumber ad; longer text is cut short with “…” to keep the design’s ad size. Leave empty to hide.',
        placeholder: 'Certified payroll, union fringes and job costing in one place.',
      },
      buttonLabel: {
        label: 'Button label',
        description:
          'Text ads. Shows on: the card’s button (needs a Link URL), up to 24 characters. Leave empty to use “Learn more”.',
        placeholder: 'See how it works',
      },
      linkUrl: {
        label: 'Link URL',
        description:
          'Optional. Where the banner goes when clicked: a full address with https:// (add any tracking parameters) or a site path like /events. Leave empty for a banner that isn’t a link (text ads then show no button).',
        placeholder: 'https://example.com/?utm_source=coe&utm_medium=banner',
      },
      newTab: {
        label: 'Open in new tab',
        description: 'Opens the link in a new browser tab.',
      },
      showLabel: {
        label: 'Show “Sponsored” label',
        description:
          'Shows a small “Sponsored” label in the top-right corner of the banner. Keep it on for paid placements.',
      },
      active: {
        label: 'Active',
        description: 'Untick to stop showing this banner everywhere, whatever its dates.',
      },
      startDate: {
        label: 'Start date',
        description:
          'Optional. First day the banner shows (US Eastern time); it appears within an hour of midnight. Leave empty to start straight away.',
      },
      endDate: {
        label: 'End date',
        description:
          'Optional. Last day the banner shows; it disappears within an hour after that day ends. Leave empty to keep it running.',
      },
      weight: {
        label: 'Weight',
        description:
          'All active banners rotate randomly in every banner spot on the site. Weight 2 shows about twice as often as weight 1.',
      },
    },
  },

  pages: {
    description:
      'Browser-tab and search titles for the fixed pages: home, all events, calendar and my events. Changes go live when you save.',
    tabs: {
      0: { label: 'Content', description: 'Which page this is and its title.' },
      1: SEO_TAB,
    },
    fields: {
      ...availableIn,
      route: {
        label: 'Page',
        description:
          'Required. Which fixed page these settings are for. Each page can have one entry.',
        options: {
          '/': 'Homepage (/)',
          '/events': 'All events (/events)',
          '/calendar': 'Calendar (/calendar)',
          '/my-events': 'My events (/my-events)',
        },
      },
      title: {
        label: 'Page title',
        description:
          'Required. Shows on: the browser tab and search results, followed by “ | Construction Owners Events” (the homepage title is used exactly as typed). Aim for about 60 characters in total.',
        placeholder: 'All 2027 construction events',
      },
      meta: seoGroup('{Page title}', 'the default meta description from “SEO defaults”'),
      ...seoExtras,
    },
  },

  users: {
    description:
      'People who can sign in to this admin. Admins can do everything, including visitor data and users. Editors manage content only.',
    fields: {
      email: {
        label: 'Email',
        description: 'Required. Used to sign in and to receive password reset emails.',
        placeholder: 'name@company.com',
      },
      name: {
        label: 'Name',
        description: 'Their name, shown in the admin only.',
        placeholder: 'Jordan Lee',
      },
      role: {
        label: 'Role',
        description: 'Required. Only admins can change roles.',
        options: {
          admin: 'Admin (everything, including leads and users)',
          editor: 'Editor (content only)',
        },
      },
    },
  },

  visitors: {
    description: `People who signed up on the site to RSVP, open an event guide or turn on alerts. One record per email, shared by the US and Canada sites; unsubscribing stops email from both sites. Only admins can see this list. Deleting a visitor (for example on a privacy request) also deletes their RSVPs, guide downloads and RSVP cancellations; their alert sign-ups and email log entries stay, without the link to them. ${LEADS_NOTE}`,
    fields: {
      email: {
        label: 'Email',
        description: 'The visitor’s email address. One record per address. Shows on: not public.',
      },
      fullName: {
        label: 'Full name',
        description: 'As typed on the sign-up form. Shows on: emails (“Hi …”).',
      },
      company: {
        label: 'Company',
        description: 'As typed on the sign-up form. Shows on: not public.',
      },
      role: {
        label: 'Job role',
        description:
          'As chosen on the sign-up form. Shows on: the anonymous “Who’s going” counts on event pages, and Insights.',
      },
      fieldEmployees: {
        label: 'Field employees',
        description: 'Company size as chosen on the form. Shows on: Insights only.',
      },
      mainSegment: {
        label: 'Main segment',
        description: 'The segment they picked as their main interest. Shows on: not public.',
      },
      emailOptIn: {
        label: 'Email opt-in',
        description:
          'Ticked when the visitor agreed to event emails. Unticked automatically when they unsubscribe.',
      },
      optInAt: {
        label: 'Opted in at',
        description: 'When they agreed to emails. Set by the site.',
      },
      optInConsentAt: {
        label: 'Canada consent given at',
        description:
          'Canada site only (anti-spam law, CASL): when they ticked “Send me updates about the events I pick”, which starts unticked there. Empty if they only signed up on the US site.',
      },
      optInConsentCountry: {
        label: 'Canada consent country',
        description:
          'Canada site only: the country their connection came from when they consented (two letters, e.g. CA).',
      },
      optInConsentWording: {
        label: 'Canada consent wording',
        description:
          'Canada site only: which version of the opt-in text they agreed to (the text for each version is kept in the site code).',
      },
      emailStatus: {
        label: 'Email status',
        description:
          'Set automatically from unsubscribes and bounce reports. Emails only go to “OK”.',
        options: {
          ok: 'OK (can be emailed)',
          bounced: 'Bounced (address doesn’t work)',
          unsubscribed: 'Unsubscribed',
        },
      },
      unsubscribeToken: {
        label: 'Unsubscribe code',
        description: 'Hidden. The private code in this visitor’s unsubscribe links.',
      },
    },
  },

  rsvps: {
    description: `Who said they’re going to which event, one row per email and event (a person can RSVP with more than one email). Shows on: the going counts on event pages and in Insights. Only admins can see this list. ${LEADS_NOTE}`,
    fields: {
      visitor: {
        label: 'Visitor',
        description: 'The person who is going (one visitor per email).',
      },
      event: { label: 'Event', description: 'The event they’re going to.' },
      email: {
        label: 'Email',
        description:
          'The email this RSVP was made with. Its confirmation, reminders and update emails go here only. Taken from the visitor; read-only.',
      },
      locale: {
        label: 'Site',
        description:
          'The site the RSVP was made on. Its emails use that site’s wording and links, and My events links the event there. Set by the site.',
        options: { us: 'United States', ca: 'Canada' },
      },
    },
  },

  'rsvp-cancellations': {
    description: `One row each time a visitor removes an event from My events, with the reason they chose. Their RSVP is deleted and attendee reminders and update emails for that event stop (a separate email alert for the event keeps working). If they select Undo within a few seconds, the RSVP comes back and this row is deleted. Shows on: the “Removed” counts and reasons in Insights and the CSV export. Editors and admins can view them; only admins can delete them (nobody can edit them). ${LEADS_NOTE}`,
    fields: {
      visitor: { label: 'Visitor', description: 'The person who removed the event.' },
      event: {
        label: 'Event',
        description:
          'The event they removed from My events. Empty if the event has since been deleted.',
      },
      eventName: {
        label: 'Event name',
        description: 'The event’s name when they removed it, kept after the event is deleted.',
      },
      reason: {
        label: 'Reason',
        description: 'The reason they picked in the “Remove from My events?” dialog.',
        options: {
          'not-attending': 'I’m no longer attending',
          dates: 'The dates don’t work for me',
          travel: 'Travel cost or distance',
          mistake: 'I added it by mistake',
          'prefer-not': 'Prefer not to say',
          other: 'Other',
        },
      },
      cancelledAt: { label: 'Removed at', description: 'When they removed the event.' },
      note: {
        label: 'Note',
        description:
          'What they typed when the reason is “Other” (up to 200 characters). Empty otherwise.',
      },
    },
  },

  'event-subscriptions': {
    description: `Alert sign-ups for a single event (people who asked to hear about changes). Editors can view them; only admins can change them. ${LEADS_NOTE}`,
    fields: {
      email: { label: 'Email', description: 'Where the alerts go.' },
      event: { label: 'Event', description: 'The event they follow.' },
      visitor: {
        label: 'Visitor',
        description: 'Their visitor record, when they have one.',
      },
      active: {
        label: 'Active',
        description: 'Unticked automatically when they unsubscribe. Inactive alerts get no email.',
      },
      locale: {
        label: 'Site',
        description:
          'The site the alert was turned on from. Its emails use that site’s wording and links. Set by the site.',
        options: { us: 'United States', ca: 'Canada' },
      },
      consentAt: {
        label: 'Consent given at',
        description:
          'Canada site only (anti-spam law, CASL): when they ticked the consent box. Empty for US sign-ups, which don’t ask.',
      },
      consentCountry: {
        label: 'Consent country',
        description:
          'Canada site only: the country their connection came from when they consented (two letters, e.g. CA).',
      },
      consentWording: {
        label: 'Consent wording',
        description:
          'Canada site only: which version of the consent text they agreed to (the text for each version is kept in the site code).',
      },
      unsubscribeToken: {
        label: 'Unsubscribe code',
        description: 'Hidden. The private code in this subscription’s unsubscribe links.',
      },
    },
  },

  'guide-downloads': {
    description: `One row each time a visitor opens an event’s guide (Events → Event guide). Shows on: the download counts in Insights. Editors can view them; only admins can change them. ${LEADS_NOTE}`,
    fields: {
      visitor: { label: 'Visitor', description: 'Who downloaded the guide.' },
      event: { label: 'Event', description: 'Which event’s guide they downloaded.' },
      locale: {
        label: 'Site',
        description:
          'The site the guide was downloaded from (that site’s wording). Set by the site.',
        options: { us: 'United States', ca: 'Canada' },
      },
    },
  },

  'email-log': {
    description: `Every email the site has sent, used to make sure nobody gets the same email twice. Emails deliberately not sent (test mode on previews) are listed too, as “Skipped”. Bounce and spam reports from Resend update the status here. Editors can view it; only admins can change it. ${LEADS_NOTE}`,
    fields: {
      visitor: { label: 'Visitor', description: 'The visitor the email went to, if any.' },
      email: { label: 'Recipient', description: 'The address the email was sent to.' },
      event: { label: 'Event', description: 'The event the email was about.' },
      type: {
        label: 'Email type',
        description: 'Which email this was.',
        options: {
          confirmation: 'RSVP confirmation',
          reminder_14d: 'Reminder, 14 days before',
          reminder_2d: 'Reminder, 2 days before',
          update: 'Event update (dates, place or status)',
          subscribe_confirm: 'Alerts confirmation',
        },
      },
      changeKey: {
        label: 'Change ID',
        description:
          'For update emails: identifies the change, so the same change is never emailed twice.',
      },
      resendId: {
        label: 'Resend message ID',
        description:
          'The email service’s ID for this message. Links bounce and spam reports back to this entry.',
      },
      status: {
        label: 'Delivery status',
        description:
          'Updated automatically from Resend’s reports. “Skipped” means the site chose not to send it (test mode on a preview); a real send later replaces it.',
        options: {
          sent: 'Sent',
          bounced: 'Bounced',
          complained: 'Marked as spam',
          skipped_test: 'Skipped (not a test recipient)',
          skipped_no_test_list: 'Skipped (preview without test recipients)',
          skipped_no_key: 'Skipped (no Resend key)',
        },
      },
      sentAt: { label: 'Sent at', description: 'When the email was sent (or skipped).' },
    },
  },

  redirects: {
    description:
      'Old addresses that forward visitors to new ones. Added automatically when you change a URL slug on a published page; you can also add your own.',
    fields: {
      from: {
        label: 'From (old address)',
        description: 'Required. The old path, starting with /.',
        placeholder: '/events/old-event-name',
      },
      to: { label: 'To (new address)', description: 'Where visitors are sent instead.' },
      'to.type': {
        label: 'Link type',
        description: 'Pick a page on this site, or type an address.',
        options: { reference: 'Page on this site', custom: 'Custom address' },
      },
      'to.reference': {
        label: 'Page',
        description: 'The page to send visitors to.',
      },
      'to.url': {
        label: 'Custom address',
        description: 'A path such as /events/new-name, or a full https:// address.',
        placeholder: '/events/new-event-name',
      },
      type: {
        label: 'Redirect type',
        description: 'Use 301 unless the move is temporary.',
        options: { '301': '301: permanent (normal)', '302': '302: temporary' },
      },
    },
  },
}

export const GLOBAL_HELP: Record<string, EntityHelp> = {
  'home-settings': {
    description:
      'The homepage text, hero card, quick links and banner, plus the footer’s state and city links. Changes go live when you save.',
    fields: {
      ...showOn({
        featured: 'The “Featured events” section on the homepage.',
        top10: 'The “Top 10” guide section on the homepage.',
        segments: 'The “Browse by segment” section on the homepage.',
        upcoming: 'The “Coming up next” section on the homepage.',
        banner: 'The sponsored banner on the homepage.',
        states: 'The “By state and province” section on the homepage.',
        months: 'The “By month” section on the homepage.',
      }),
      heroEvent: {
        label: 'Hero event',
        description:
          'The big card at the top of the homepage. Pick a published event. Leave empty to hide this on the site. Canada can pick its own; empty uses the US pick. If the hero event isn’t on the Canada site, the Canada homepage shows the first featured event that is (by featured order) instead, and no hero only if there is none.',
      },
      heroBadge: {
        label: 'Hero badge',
        description: 'Small label on the hero card. Leave empty to hide this on the site.',
        placeholder: 'Most anticipated',
      },
      quickLinks: {
        label: 'Quick links',
        description:
          'Shows on: the chips under the homepage search, in this order. Leave empty to hide this on the site. A link to a page that isn’t on the site being edited is left out there (a warning shows under it).',
      },
      'quickLinks.label': {
        label: 'Link text',
        description: 'Required. Shows on: the chip.',
        placeholder: 'Las Vegas',
      },
      'quickLinks.path': {
        label: 'Link path',
        description: 'Required. A page on this site, starting with /.',
        placeholder: '/cities/las-vegas',
      },
      runEvent: {
        label: 'Run an event block',
        description:
          'Shows on: the homepage only, right below Featured events (first after the hero when there are none). Two cards for event organizers: list an event, and media partnership. Per country: switch the locale at the top to give Canada its own text and links; each field Canada leaves as it is inherits the US one (“Inherited from US”). Off on both sites until “Show block” is ticked.',
      },
      'runEvent.show': {
        label: 'Show block',
        description:
          'Tick a country to show the block on that site’s homepage. Set up the buttons first: a card without a complete action (a link, or a HubSpot form) has no button.',
      },
      'runEvent.show.us': { description: 'Show it on the United States site.' },
      'runEvent.show.ca': { description: 'Show it on the Canada site.' },
      'runEvent.heading': {
        label: 'Heading',
        description:
          'Shows on: the large heading above the two cards. Leave empty to hide this on the site.',
        placeholder: 'Running a construction event?',
      },
      'runEvent.list': {
        label: '“List your event” card',
        description: 'The first card. Leave its title and text empty to hide the card on the site.',
      },
      'runEvent.list.title': {
        label: 'Title',
        description: 'Shows on: the bold line at the top of the card.',
        placeholder: 'List your event',
      },
      'runEvent.list.badge': {
        label: 'Badge',
        description:
          'The small orange label next to the title. Leave empty to hide this on the site.',
        placeholder: 'Free',
      },
      'runEvent.list.text': {
        label: 'Text',
        description: 'A sentence or two under the title. Leave empty to hide this on the site.',
      },
      ...runEventButtonHelp('list', 'Submit your event', false),
      'runEvent.partner': {
        label: '“Media partner” card',
        description:
          'The second card. Leave its title and text empty to hide the card on the site.',
      },
      'runEvent.partner.title': {
        label: 'Title',
        description: 'Shows on: the bold line at the top of the card.',
        placeholder: 'Make Construction Owners your media partner',
      },
      'runEvent.partner.text': {
        label: 'Text',
        description:
          'What a media partnership includes (news coverage, a photo gallery and an event hub). Leave empty to hide this on the site.',
      },
      ...runEventButtonHelp('partner', 'Become a media partner', true),
      featuredCities: {
        label: 'Featured cities',
        description:
          'Shows on: the city guides on the site, and first in the footer “By city” column when it’s set to “Site order” (Site settings → Navigation & footer).',
      },
      homepageBanner: {
        label: 'Homepage banner',
        description:
          'The ad on the homepage, after “Coming up next” (where the design has its ad). Custom banner shows only on the homepage. Site-wide banners are managed in Marketing → Banners. Per country: switch the locale at the top to give Canada its own setting or banner. Each field Canada leaves as it is inherits the US one (“Inherited from US”) and follows later US edits; on /ca, Site-wide banners rotates the banners available in Canada.',
      },
      'homepageBanner.mode': {
        label: 'Show on homepage',
        description:
          'Hidden: no ad on the homepage. Custom banner: the banner set up below, only on the homepage. Site-wide banners: the same random rotation as the rest of the site (Marketing → Banners).',
        options: { hidden: 'Hidden', custom: 'Custom banner', site: 'Site-wide banners' },
      },
      'homepageBanner.sponsor': {
        label: 'Sponsor',
        description: 'Optional. The company this banner is for (Marketing → Sponsors). Admin only.',
      },
      'homepageBanner.kind': {
        label: 'Banner type',
        description:
          'Image banner: your own artwork (desktop image, plus an optional mobile image). Text ad: the site’s cream ad card with logo text, headline, body and a button (no artwork needed; fits every screen).',
        options: { image: 'Image banner', text: 'Text ad' },
      },
      'homepageBanner.desktopImage': {
        label: 'Desktop image',
        description:
          'Required for image banners. Shows on: the homepage spot on computers and tablets. The spot is the design’s ad box, 1132 × 127 px on a laptop: make the image 2264 × 254 px, JPG or WebP, under 500 KB. It fills the box and is cropped to fit, centred. On smaller laptops and tablets the box is taller (about 935 × 151 px, then 711 × 175 px), so the sides get cropped: keep the logo and message in the middle third, and clear of the top-right corner (the “Sponsored” label).',
      },
      'homepageBanner.mobileImage': {
        label: 'Mobile image',
        description:
          'Optional. Shows on: the homepage spot on phones (342 × 306 px on a typical phone). Make it 684 × 612 px, JPG or WebP, under 500 KB; it is cropped to fit, centred, so keep the message in the middle third. Without it, phones show no banner (text ads fit phones automatically).',
      },
      'homepageBanner.alt': {
        label: 'Alt text',
        description:
          'Optional. Describes the image for screen readers and search engines. If empty, the site uses the event or page name. For a banner: what it says, e.g. “Lumber: payroll built for construction”; if empty, the image’s own alt text or the sponsor’s name is used.',
        placeholder: 'Lumber: payroll built for construction',
      },
      'homepageBanner.brand': {
        label: 'Brand',
        description:
          'Text ads. What shows on the left of the card: the logo text below, or a logo image.',
      },
      'homepageBanner.logo': {
        label: 'Logo image',
        description:
          'Text ads with “Logo image”. Required then. Shows on: the left of the card, at the size chosen under “Logo size”, never stretched or cropped. Use an SVG, or a PNG with a transparent background at least 560px wide. Its alt text is the logo text if typed, else the sponsor’s name.',
      },
      'homepageBanner.logoSize': {
        label: 'Logo size',
        description:
          'Text ads with “Logo image”. How big the logo shows, at most: Small 40px tall (160px wide), Medium 56px (220px), Large 72px (280px); wide logos reach the width limit first. Image size: the image’s own size in pixels (a 300 × 80 image shows 300 × 80), narrowed only to fit the card. Upload it at the size it should show; it looks less sharp on high-resolution screens than the other sizes.',
      },
      'homepageBanner.wordmark': {
        label: 'Logo text',
        description:
          'Text ads with “Logo text”. Short brand text on the left of the card (up to 14 characters). Leave empty to hide. With a logo image, it is the image’s alt text.',
        placeholder: 'Lumber',
      },
      'homepageBanner.headline': {
        label: 'Headline',
        description:
          'Required for text ads. Shows on: the card, in bold. The spot keeps the design’s ad size, so keep it about as long as the example (30 characters); longer text is cut short with “…”.',
        placeholder: 'Payroll built for construction',
      },
      'homepageBanner.body': {
        label: 'Body',
        description:
          'Text ads. One or two sentences under the headline, about 160 characters like the Lumber ad; longer text is cut short with “…” to keep the design’s ad size. Leave empty to hide.',
        placeholder: 'Certified payroll, union fringes and job costing in one place.',
      },
      'homepageBanner.buttonLabel': {
        label: 'Button label',
        description:
          'Text ads. Shows on: the card’s button (needs a Link URL), up to 24 characters. Leave empty to use “Learn more”.',
        placeholder: 'See how it works',
      },
      'homepageBanner.linkUrl': {
        label: 'Link URL',
        description:
          'Optional. Where the banner goes when clicked: a full address with https:// (add any tracking parameters) or a site path like /events. Links are marked as sponsored for search engines. Leave empty for a banner that isn’t a link (text ads then show no button).',
        placeholder: 'https://example.com/?utm_source=coe&utm_medium=homepage-banner',
      },
      'homepageBanner.newTab': {
        label: 'Open in new tab',
        description: 'Opens the link in a new browser tab.',
      },
      'homepageBanner.showLabel': {
        label: 'Show “Sponsored” label',
        description:
          'Shows a small “Sponsored” label in the top-right corner of the banner. Keep it on for paid placements.',
      },
      'homepageBanner.startDate': {
        label: 'Start date',
        description:
          'Optional. First day the banner shows (US Eastern time); it appears within an hour of midnight. Leave empty to start straight away.',
      },
      'homepageBanner.endDate': {
        label: 'End date',
        description:
          'Optional. Last day the banner shows (US Eastern time); it stops at midnight when that day ends. Leave empty to keep it running.',
      },
      'homepageBanner.fallbackOutsideDates': {
        label: 'Outside these dates, show site-wide banners instead',
        description:
          'Before the start date or after the end date: ticked, the homepage shows the site-wide rotation (Marketing → Banners); unticked, it shows no banner. Off by default.',
      },
      heroCopy: {
        label: 'Hero text',
        description: 'The heading, intro and search box at the top of the homepage.',
      },
      'heroCopy.title': {
        label: 'Heading',
        description: 'Shows on: the big homepage heading. Leave empty to use the default.',
      },
      'heroCopy.lede': {
        label: 'Intro',
        description:
          'Shows on: under the homepage heading. {count} is replaced by the number of published events. Leave empty to hide this on the site.',
      },
      'heroCopy.searchPlaceholder': {
        label: 'Search box hint',
        description:
          'Grey hint text inside the homepage search box. Leave empty to hide this on the site.',
      },
      featuredCopy: {
        label: 'Featured events text',
        description:
          'Heading of the “Featured events” section. The section only shows when at least one published event has “Featured on homepage” ticked.',
      },
      'featuredCopy.kicker': {
        label: 'Small label',
        description:
          'The small orange label above the heading. Leave empty to hide this on the site.',
      },
      'featuredCopy.title': {
        label: 'Heading',
        description: 'The section heading. Leave empty to use the default.',
      },
      'featuredCopy.partnerSubtitle': {
        label: 'Subtitle (media partner)',
        description:
          'Used when at least one featured event is a media partner. Leave empty to hide this on the site.',
      },
      'featuredCopy.subtitle': {
        label: 'Subtitle',
        description:
          'Used when none of the featured events is a media partner. Leave empty to hide this on the site.',
      },
      sectionCopy: {
        label: 'Section headings',
        description:
          'Headings and subtitles of the other homepage sections. Leave a heading empty to use the default; leave a subtitle empty to hide it. A section with nothing to list is hidden.',
      },
      'sectionCopy.top10Title': {
        label: 'Top 10 heading',
        description: 'Heading of the homepage Top 10 section. Leave empty to use the default.',
      },
      'sectionCopy.top10Subtitle': {
        label: 'Top 10 subtitle',
        description:
          'Line under the heading of the homepage Top 10 section. Leave empty to hide this on the site.',
      },
      'sectionCopy.segmentsTitle': {
        label: 'Segments heading',
        description: 'Heading of the “Explore by segment” section. Leave empty to use the default.',
      },
      'sectionCopy.segmentsSubtitle': {
        label: 'Segments subtitle',
        description:
          'Line under the heading of the “Explore by segment” section. Leave empty to hide this on the site.',
      },
      'sectionCopy.upcomingTitle': {
        label: 'Coming up next heading',
        description: 'Heading of the “Coming up next” section. Leave empty to use the default.',
      },
      'sectionCopy.upcomingSubtitle': {
        label: 'Coming up next subtitle',
        description:
          'Line under the heading of the “Coming up next” section. Leave empty to hide this on the site.',
      },
      'sectionCopy.statesTitle': {
        label: 'States and provinces heading',
        description:
          'Heading of the “Explore by state and province” section. Leave empty to use the default.',
      },
      'sectionCopy.statesSubtitle': {
        label: 'States and provinces subtitle',
        description:
          'Line under the heading of the “Explore by state and province” section. Leave empty to hide this on the site.',
      },
      'sectionCopy.monthsTitle': {
        label: 'Months heading',
        description: 'Heading of the “Explore by month” section. Leave empty to use the default.',
      },
    },
  },

  'site-settings': {
    description:
      'Site-wide name, and default titles and description for search engines. Changes go live when you save.',
    tabs: {
      0: {
        label: 'Content',
        description: 'Site name, and default titles and description.',
      },
      1: {
        label: 'SEO',
        description:
          'Not used by the site. Use “Default title” and “Default meta description” on the Content tab instead.',
      },
    },
    fields: {
      ...showOn({
        segmentIntro: 'The intro text at the top of segment pages.',
        stateIntro: 'The intro text at the top of state and province pages.',
        cityIntro: 'The intro text at the top of city pages.',
        monthIntro: 'The intro text at the top of month pages.',
        guideIntro: 'The intro text at the top of guide pages.',
      }),
      showUndatedEvents: {
        label: 'Show events with dates to be announced',
        description:
          'When off, events without dates are hidden from the site until dates are added. They stay in the admin.',
      },
      siteName: {
        label: 'Site name',
        description:
          'Required. Shows on: link previews on social media, and as the app name when saved to a phone home screen.',
        placeholder: 'Construction Owners Events 2027',
      },
      titleTemplate: {
        label: 'Title template',
        description:
          'Required. Added to every page title; %s is replaced by the page’s own title. Shows on: browser tabs and search results.',
        placeholder: '%s | Construction Owners Events',
      },
      defaultTitle: {
        label: 'Default title',
        description:
          'Required. The homepage title when there’s no “Page SEO” entry for it. Aim for about 60 characters. Shows on: the browser tab and search results.',
        placeholder: 'Construction Owners Events 2027 | Find construction events worth the trip',
      },
      defaultDescription: {
        label: 'Default meta description',
        description:
          'Required. Aim for about 155 characters. Shows on: search results for any page without its own description.',
      },
      organization: {
        label: 'Organization',
        description:
          'Who publishes the site, for search engines (structured data). Not shown on the page.',
      },
      'organization.name': {
        label: 'Organization name',
        description: 'Required.',
        placeholder: 'Construction Owners',
      },
      'organization.url': {
        label: 'Organization website',
        description: 'Required. Full address with https://.',
        placeholder: 'https://example.com',
      },
      'organization.logoPath': {
        label: 'Logo path',
        description: 'Required. A path on this site or a full URL.',
        placeholder: '/brand/logo-full.png',
      },
      postalAddress: {
        label: 'Company postal address',
        description:
          'Required. The company’s mailing address, one line per line (street, city and state or province, ZIP or postal code, country). Anti-spam law requires it in every marketing email. Shows on: the footer of every email and the site footer. Settings can’t be saved without it.',
        placeholder: '123 Main Street, Suite 400\nAustin, TX 78701\nUnited States',
      },
      hubspotForms: {
        label: 'HubSpot forms',
        description:
          'The HubSpot forms behind the homepage “Running a construction event?” buttons. A button with no link of its own opens its form here in a popup: “Submit your event” on the list card, “Media partner” on the partner card. A form with an empty or invalid ID has no button. To edit Canada, switch the locale at the top: every field shows the US value (“Inherited from US”) until you change it there.',
      },
      'hubspotForms.portalId': {
        label: 'HubSpot Portal ID',
        description:
          'The HubSpot account number: the “portalId” (or the number in …/forms/embed/<number>.js) in a form’s embed code. Numbers only. Used by both forms.',
        placeholder: '24336868',
      },
      'hubspotForms.region': {
        label: 'HubSpot region',
        description:
          'The “region” in the embed code: na1 for most US accounts; eu1 for accounts hosted in the EU.',
      },
      'hubspotForms.submitEventFormId': {
        label: '“Submit your event” Form ID',
        description:
          'The “formId” (data-form-id) in the form’s embed code, like 1a2b3c4d-1234-5678-9abc-1234567890ab. Opens from the “List your event” card. Leave empty to hide that button (unless the card has its own link or IDs).',
        placeholder: '1a2b3c4d-1234-5678-9abc-1234567890ab',
      },
      'hubspotForms.mediaPartnerFormId': {
        label: '“Media partner” Form ID',
        description:
          'The “formId” in the media partner form’s embed code. Opens from the media partner card. Leave empty to hide that button (unless the card has its own link or IDs).',
        placeholder: '1a2b3c4d-1234-5678-9abc-1234567890ab',
      },
      galleryAspectRatio: {
        label: 'Gallery aspect ratio',
        description:
          'Required. The shape of every photo in event media galleries (width:height). Upload gallery photos in this shape so nothing important is cropped; 3:2 suits most camera photos. Shows on: the event page “Media gallery”.',
        options: {
          '3:2': '3:2 (most camera photos)',
          '4:3': '4:3',
          '16:9': '16:9 (widescreen)',
          '1:1': '1:1 (square)',
        },
      },
      galleryInitialCount: {
        label: 'Gallery photos shown first',
        description:
          'Required. How many photos an event’s media gallery shows before the “Load more” button (default 6). Highlighted photos are shown big in this first set. Shows on: the event page “Media gallery”.',
      },
      galleryBatchSize: {
        label: 'Photos per “Load more”',
        description:
          'Required. How many more photos each “Load more” click adds (default 6). Each set is arranged as its own gap-free block. Shows on: the event page “Media gallery”.',
      },
      meta: {
        label: 'Search and sharing',
        description: 'Not used by the site; see “Default title” and “Default meta description”.',
      },
      ...seoExtras,
    },
  },
  navigation: {
    description:
      'The links in the site header and footer, per country: switch the locale at the top to edit the Canada site. Every Canada field shows the US value (“Inherited from US”) and follows later US edits until you change it there. Links to pages on this site get /ca added on the Canada site automatically. Changes go live when you save.',
    tabs: {
      0: {
        label: 'Header',
        description:
          'The main menu at the top of every page (on phones, under the “Menu” button). The logo and the US | Canada switch always show.',
      },
      1: {
        label: 'Footer columns',
        description:
          'The footer heading and subheading, then the link columns: four automatic ones (filled from the site’s guides, segments, states and provinces, and cities) and any columns of your own, shown after them.',
      },
      2: {
        label: 'Footer bottom',
        description:
          'The small print next to the logo, social links under the logo, then a copyright line and small links (Privacy, Terms…) at the very bottom. Each is hidden while empty. The privacy policy (Content → Pages, slug “privacy-policy”) is added to the bottom links by itself once it’s published.',
      },
      3: {
        label: 'Privacy',
        description:
          'The line under the “I’m going”, event guide and “Get updates” forms. The privacy policy page itself is in Content → Pages.',
      },
    },
    fields: {
      headerLinks: {
        label: 'Header links',
        description:
          'Shows on: the main menu, in this order (drag to reorder). Each link needs a label and a page or URL. A link lights up on its own page.',
      },
      'headerLinks.label': {
        label: 'Label',
        description: 'Required. The text of the link.',
        placeholder: 'All events',
      },
      'headerLinks.linkType': {
        label: 'Links to',
        description:
          'Page on this site: pick it from the list (the right address for each country site). Custom URL: type any address.',
      },
      'headerLinks.page': {
        label: 'Page',
        description: 'Required. The page the link opens.',
      },
      'headerLinks.url': {
        label: 'URL',
        description:
          'Required. A page on this site starting with / (for example /segments/roofing-and-exteriors; /ca is added on the Canada site), or a full link starting with https://.',
        placeholder: '/events',
      },
      'headerLinks.newTab': {
        label: 'Open in new tab',
        description: 'Tick for links to other websites, so visitors keep this site open.',
      },
      footerHeading: {
        label: 'Footer heading',
        description: 'Required. Shows on: the large heading at the top of the footer.',
      },
      footerSubheading: {
        label: 'Footer subheading',
        description: 'Required. Shows on: the line under the footer heading.',
      },
      autoColumns: {
        label: 'Automatic columns',
        description:
          'Filled from the site’s content: new guides, segments, states and provinces and cities appear on their own unless hidden here. Only items on this country’s site with published events are listed (a guide needs at least one event).',
      },
      ...autoColumnHelp(
        'guides',
        'Popular guides',
        'guides',
        'Site order: the guides’ “Sort order”. Most events: guides with the most events first.',
      ),
      ...autoColumnHelp(
        'segments',
        'By segment',
        'segments',
        'Site order: the segments’ “Sort order”. Most events: segments with the most published events first.',
      ),
      ...autoColumnHelp(
        'states',
        'By state and province',
        'states and provinces',
        'Site order: A–Z. Most events: the states and provinces with the most published events first.',
      ),
      ...autoColumnHelp(
        'cities',
        'By city',
        'cities',
        'Site order: the homepage’s featured cities first (Home settings), then A–Z. Most events: the cities with the most published events first.',
      ),
      footerColumns: {
        label: 'Custom columns',
        description:
          'Columns of your own, after the automatic ones, in this order (drag to reorder). A column needs a heading and at least one link. Leave empty to hide this on the site.',
      },
      'footerColumns.heading': {
        label: 'Heading',
        description: 'Required. Shows on: the bold line at the top of the column.',
        placeholder: 'About us',
      },
      'footerColumns.links': {
        label: 'Links',
        description: 'The links in the column, in this order (drag to reorder).',
      },
      'footerColumns.links.label': {
        label: 'Label',
        description: 'Required. The text of the link.',
        placeholder: 'Contact',
      },
      'footerColumns.links.url': {
        label: 'URL',
        description:
          'Required. A page on this site starting with / (/ca is added on the Canada site), or a full link starting with https://. mailto: and tel: links work too.',
        placeholder: 'https://www.constructionowners.com/contact',
      },
      'footerColumns.links.newTab': {
        label: 'Open in new tab',
        description: 'Tick for links to other websites, so visitors keep this site open.',
      },
      footerDisclaimer: {
        label: 'Footer disclaimer',
        description:
          'Shows on: the small print at the bottom of the footer, next to the logo. Leave empty to hide this on the site.',
      },
      social: {
        label: 'Social links',
        description:
          'Links to the company’s social profiles, each starting with https://. Shows on: icons under the logo in the site footer and links in the footer of every email. Each one is hidden while empty.',
      },
      'social.linkedin': {
        label: 'LinkedIn',
        description: 'The full link to the LinkedIn profile. Leave empty to hide this on the site.',
        placeholder: 'https://www.linkedin.com/company/construction-owners',
      },
      'social.x': {
        label: 'X',
        description: 'The full link to the X profile. Leave empty to hide this on the site.',
        placeholder: 'https://x.com/constructionowners',
      },
      'social.facebook': {
        label: 'Facebook',
        description: 'The full link to the Facebook profile. Leave empty to hide this on the site.',
        placeholder: 'https://www.facebook.com/constructionowners',
      },
      'social.instagram': {
        label: 'Instagram',
        description:
          'The full link to the Instagram profile. Leave empty to hide this on the site.',
        placeholder: 'https://www.instagram.com/constructionowners',
      },
      'social.youtube': {
        label: 'YouTube',
        description: 'The full link to the YouTube profile. Leave empty to hide this on the site.',
        placeholder: 'https://www.youtube.com/@constructionowners',
      },
      copyright: {
        label: 'Copyright line',
        description:
          'Shows on: the bottom line of the footer. {year} is replaced by the current year. Leave empty to hide this on the site.',
        placeholder: '© {year} Construction Owners. All rights reserved.',
      },
      bottomLinks: {
        label: 'Bottom links',
        description:
          'Small links at the very bottom of the footer (Privacy, Terms…), in this order (drag to reorder). Leave empty to hide this on the site.',
      },
      'bottomLinks.label': {
        label: 'Label',
        description: 'Required. The text of the link.',
        placeholder: 'Privacy policy',
      },
      'bottomLinks.url': {
        label: 'URL',
        description:
          'Required. A page on this site starting with / (/ca is added on the Canada site), or a full link starting with https://.',
        placeholder: 'https://www.constructionowners.com/privacy',
      },
      formPrivacyNote: {
        label: 'Form privacy note',
        description:
          'Shows on: one small line under the “I’m going”, event guide and “Get updates” forms. The words in [square brackets] link to the privacy policy (Content → Pages, slug “privacy-policy”) while it’s published on this site; until then they show as plain text. Leave empty to hide the line.',
        placeholder: 'We use your details to send event updates. See our [Privacy policy].',
      },
    },
  },
}

/* ---------------- applying it ---------------- */

type Missing = string[]

function applyToField(field: Field, help: FieldHelp) {
  const f = field as Field & {
    label?: unknown
    admin?: Record<string, unknown>
    options?: (string | { label: unknown; value: string })[]
  }
  if (help.label) f.label = help.label
  if (help.description || help.placeholder) {
    f.admin = {
      ...f.admin,
      ...(help.description ? { description: help.description } : {}),
      ...(help.placeholder ? { placeholder: help.placeholder } : {}),
    }
  }
  if (help.options && Array.isArray(f.options)) {
    f.options = f.options.map((o) => {
      const value = typeof o === 'string' ? o : o.value
      const label = help.options![value]
      return label ? { label, value } : o
    })
  }
}

function walk(
  fields: Field[],
  help: EntityHelp,
  prefix: string,
  missing: Missing,
  top: boolean,
  parentHidden = false,
) {
  for (const field of fields) {
    if (field.type === 'tabs') {
      field.tabs.forEach((tab: Tab, i) => {
        const t = top ? help.tabs?.[i] : undefined
        if (t) {
          if (t.label) tab.label = t.label
          tab.description = t.description
        } else if (!tab.description) missing.push(`tab ${i} (${String(tab.label)})`)
        const named = 'name' in tab && tab.name
        walk(
          tab.fields,
          help,
          named ? `${prefix}${tab.name}.` : prefix,
          missing,
          false,
          parentHidden,
        )
      })
      continue
    }
    if (!('name' in field) || !field.name) {
      if ('fields' in field && Array.isArray(field.fields))
        walk(field.fields, help, prefix, missing, false, parentHidden)
      continue
    }
    if (field.type === 'ui') continue
    const path = `${prefix}${field.name}`
    const h = help.fields[path]
    if (h) applyToField(field, h)
    const hidden =
      parentHidden || Boolean((field as { admin?: { hidden?: boolean } }).admin?.hidden)
    // The SEO plugin's own title/description/image inputs don't render descriptions;
    // their guidance lives on the `meta` group.
    const seoInput = /^meta\.(title|description|image)$/.test(path)
    if (!h?.description && !hidden && !seoInput) missing.push(path)
    if ('fields' in field && Array.isArray(field.fields)) {
      walk(field.fields, help, `${path}.`, missing, false, hidden)
    }
  }
}

/**
 * Copy field objects (and nested field/tab arrays) so help can be set per collection.
 * Plugins share field objects between collections (the SEO plugin reuses one `meta`
 * group everywhere), so editing them in place would leak text across collections.
 * Functions and other properties are kept by reference.
 */
function cloneFields(fields: Field[]): Field[] {
  return fields.map((field) => {
    const copy = { ...field } as Field & { fields?: Field[]; tabs?: Tab[] }
    if (Array.isArray(copy.fields)) copy.fields = cloneFields(copy.fields)
    if (Array.isArray(copy.tabs)) {
      copy.tabs = copy.tabs.map((tab) => ({ ...tab, fields: cloneFields(tab.fields) }))
    }
    return copy
  })
}

/** Payload plugin: put last in `plugins` so it sees fields added by other plugins. */
export const adminHelp =
  () =>
  (config: Config): Config => {
    const report: string[] = []
    for (const c of config.collections ?? []) {
      const help = COLLECTION_HELP[c.slug]
      if (!help) {
        report.push(`${c.slug}: no help entry`)
        continue
      }
      c.admin = { ...c.admin, description: help.description }
      c.fields = cloneFields(c.fields)
      const missing: Missing = []
      walk(c.fields, help, '', missing, true)
      if (missing.length) report.push(`${c.slug}: ${missing.join(', ')}`)
    }
    for (const g of config.globals ?? []) {
      const help = GLOBAL_HELP[g.slug]
      if (!help) {
        report.push(`${g.slug}: no help entry`)
        continue
      }
      g.admin = { ...g.admin, description: help.description }
      g.fields = cloneFields(g.fields)
      const missing: Missing = []
      walk(g.fields, help, '', missing, true)
      if (missing.length) report.push(`${g.slug}: ${missing.join(', ')}`)
    }
    if (report.length && process.env.NODE_ENV !== 'production') {
      console.warn(`[admin-help] fields without help text:\n  ${report.join('\n  ')}`)
    }
    return config
  }
