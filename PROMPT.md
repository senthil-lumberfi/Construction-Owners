# Build prompt: Construction Owners Events 2027 (Next.js + Payload)

You are a senior full-stack engineer. Build the web app described below, end to end, in phases. Work in small, reviewable steps, commit after each step, and stop at every **CHECKPOINT** so I can review before you continue.

**Attached file:** `reference-ui.html` (a single-file prototype). Copy it into the repo at `design/reference-ui.html`. It is the **source of truth for the UI**: layout, components, copy, colors, typography and interactions. It is also the **source of the seed data** (events, segments, guides, media partner content). Rebuild it as a production Next.js + Payload app; do not ship the prototype itself. Where this spec and the reference disagree on look or copy, follow the reference. Where they disagree on architecture, data or security, follow this spec.

---

## 1. What we are building

**Construction Owners Events 2027**: a directory of 2027 construction trade shows, conventions and association meetings across the US and Canada, "picked for the people who run construction companies".

What the app does:
- Visitors browse events by segment, state/province, city, month, curated guides (e.g. "Top 10 must-attend") or a year calendar, and search.
- Visitors click **"I'm going"**. The first time, a **profile popup** ("Tell us who you are") collects their details; after that, clicks save instantly. Saved events appear in **My events**.
- Each event shows **who's going**: a total count and a breakdown by role (owners, finance leaders, others). Names are never shown publicly.
- Visitors can **download an event planning guide** (also gated by the profile popup) and **subscribe to updates** for a single event with just an email.
- For **media partner** events, the event page becomes an **event hub** with a news feed, on-site interview videos and a photo gallery.
- Opted-in visitors and event subscribers get **emails**: confirmation, reminders before the event, and updates when an event changes.
- **Sponsored** placements (currently Lumber) appear on the home page, listing pages and the event sidebar.
- The client team manages everything in a **Payload admin dashboard**, including an **Insights** view of attendance by role.

What it is **not**:
- No visitor accounts or login. Visitors are identified by an httpOnly cookie (`visitor_id`). Admin login is Payload's own.
- No ticketing. "I'm going" records interest; official registration stays on organizer sites (link out).
- No realtime push updates.

---

## 2. Tech stack (use exactly this)

| Layer | Tool | Job |
|---|---|---|
| Framework | Next.js 16 (App Router, TypeScript) | Pages, server actions, SEO |
| CMS + data layer | Payload CMS 3 | Admin dashboard, collections, database management |
| Database | Neon Postgres via `@payloadcms/db-postgres` | Stores everything |
| Form validation | Zod + React Hook Form | Profile popup and subscribe form, validated in the browser and on the server |
| UI | Tailwind CSS + shadcn/ui (restyled to the reference design) | Styling, dialog, inputs |
| Images | Vercel Blob via `@payloadcms/storage-vercel-blob` | Event, video thumbnail, gallery and OG images |
| SEO | `@payloadcms/plugin-seo` + Next.js Metadata API | Meta fields, sitemap, schema |
| Redirects | `@payloadcms/plugin-redirects` | 301/302 manager |
| Email | Resend + React Email (`@payloadcms/email-resend` for Payload's own emails) | Confirmations, reminders, updates |
| Scheduler | Vercel Cron | Daily reminder job |
| Hosting | Vercel + GitHub | Deploys, preview URLs |
| PDF (approved addition) | `@react-pdf/renderer` | Event planning guide download |

Rules:
- No Drizzle/Prisma used directly; Payload's Postgres adapter handles schema and queries.
- No auth service for visitors.
- Start from `npx create-payload-app@latest` (Next.js + Postgres, blank template). Before installing, confirm the Next.js version you pin is supported by the current Payload release.
- Next.js 16: `params`/`searchParams` are Promises (await them); `cookies()`/`headers()` are async; middleware is `proxy.ts` exporting `proxy` (only if needed).
- Use `revalidatePath` after writes. Do not enable Cache Components (`'use cache'`) in v1.
- Ask me before adding any dependency not listed here.

---

## 3. Design system (port from the reference)

Port the reference's `:root` tokens into Tailwind theme values / CSS variables exactly:

- Colors: `--bg #FFFFFF`, `--bg2 #F5F6F8`, `--ink #13233A`, `--muted #5B6676`, `--line #E3E6EA`, `--brand #EC693B`, `--brand-d #D25525`, `--brand-tint #FDEEE8`, `--navy #13233A`, `--navy2 #1E3557`, `--chip #EEF1F5`, `--focus #1D6FD1`.
- Segment colors: general `#13233A`, concrete `#5F6E80`, roofing `#A9442A`, mechanical `#1C6C75`, electrical `#F2B544` (dark text on it), civil `#7E6240`, interiors `#62498A`, fire `#C2382B`, finance `#2D6A4F`. These become the `color` field on each segment (admin-editable), seeded from these values.
- Font: **Archivo** variable (weight 400–900, width axis 62–125) via `next/font/google` with the `wdth` axis. `.display` style = `font-stretch: 118%; font-weight: 850; letter-spacing: -.01em; line-height: 1.02`.
- Shadow, radii, spacing, breakpoints (760 / 860 / 900 / 980 px) and `.wrap` max-width 1180px as in the reference.
- Focus ring: `outline: 3px solid var(--focus)`; respect `prefers-reduced-motion`.
- Icons: port the reference's `ICON` (segment icons) and `UI` (pin, org, bell, news, video, photo, mic, cal, play, star) SVG paths into React icon components. Do not add an icon library.
- Logos: the reference embeds two base64 PNGs (`LOGO_FULL`, `LOGO_ICON`). Extract them to `public/brand/logo-full.png` and `public/brand/logo-icon.png` and use `next/image`.

Core components to build (match the reference markup/CSS behavior):
- `Header` (sticky, blurred, logo + "Events 2027", nav Explore · All events · Calendar · My events with active state, mobile "Menu" toggle) and `Footer` (4 link columns + logo + disclaimer).
- `Poster`: the signature event tile. Segment-colored block with a brand-orange left stripe, month label + big day range (e.g. "Jan" / "19–21"), faint segment icon art bottom-right, short name + city; variants `default`, `mini`, `tile`; optional badge ("Most anticipated", "Media partner"). Uses container queries so text scales with tile width.
- `EventRow` (list row: poster mini, name, date + place, chips, going text + button), `SegmentCard`, `StateLink`, `MonthLink`, `Chip` (incl. segment dot chip and "Construction Owners media partner" chip), `GoingButton`, `ProfileDialog`, `SponsoredAd` (banner and sidebar variants), `Toast`, `Breadcrumbs`, `EmptyState`, `MediaLightbox`.

---

## 4. Pages

### 4a. Public site

Map the prototype's hash routes to real routes:

| Page | Route | Prototype | Rendering |
|---|---|---|---|
| Home (Explore) | `/` | `#` | ISR |
| All events | `/events` | `#events` | Dynamic |
| Event detail / event hub | `/events/[slug]` | `#event-{id}` | ISR (going state hydrated client-side) |
| Segment | `/segments/[slug]` | `#segment-{g}` | ISR |
| State / province | `/states/[slug]` (e.g. `/states/nevada`, `/states/ontario`) | `#state-{ctry}-{reg}` | ISR |
| City | `/cities/[slug]` | `#city-{slug}` | ISR |
| Month | `/months/[month]` (e.g. `/months/january`) | `#month-{mon}` | ISR |
| Guide | `/guides/[slug]` | `#guide-{key}` | ISR |
| Calendar | `/calendar` | `#calendar` | Dynamic (reads cookie) |
| My events | `/my-events` | `#my-events` | Dynamic (cookie) |
| Not found | 404 | — | — |
| Unsubscribe | `/unsubscribe?token=…` | — | Dynamic |
| Sitemap + robots | `/sitemap.xml`, `/robots.txt` | — | Generated |

Use `generateStaticParams` for ISR dynamic routes. Only published events appear anywhere public.

**Home** (sections in this order, as in the reference):
1. Hero: H1 "Find the construction events worth the trip", lede with live event count, search box (submits to `/events?q=`), quick-link pills (admin-managed), and a hero card for the "Most anticipated" event (admin-selected).
2. Featured events (only if any event is a media partner): kicker "Featured events", heading "See what's happening at these events", one card per partner event with poster, meta, blurb, hub tiles (News feed / From the event floor / Media gallery with counts) and actions ("Open the event hub", going button). Two-column grid if more than one.
3. "Top 10 must-attend events of 2027": horizontal snap scroller of ranked tiles from the guide flagged as the homepage top 10, "See the full list" link.
4. "Explore by segment": grid of segment cards with icon and event count.
5. "Coming up next": next 6 events by date (from today), mini posters.
6. Sponsored ad banner.
7. "Explore by state and province": grid sorted by count, with region code badge and count.
8. "Explore by month": month pills with counts, "Open the calendar" link.

**All events**: heading + intro; filter bar (search text, segment, state/province, month, "Only my events" checkbox); "Showing N events" + "Clear filters"; month-grouped `EventRow` list; empty state "No events match. Try clearing a filter." Filters live in `searchParams` so URLs are shareable; filtering can update client-side without a full reload. Search matches name, city, organizer, venue, state name/code, segment label and trade focus.

**Segment / State / City / Month / Guide** (shared `ListingPage` layout): breadcrumb ("Explore / Segments" etc.), H1, intro (segment description, "N events in {State} this year, in {cities}", city tip, guide intro), month-grouped list (or **ranked** list with big orange rank numbers when the guide is ranked), sponsored ad at the bottom. Titles follow the reference: "{Segment} events in 2027", "Construction events in {State}, 2027", "{City} construction events and trade shows, 2027", "Construction events in {Month} 2027", guide title.

**Calendar**: H1 "2027 calendar", intro "Every event as a bar across the year, by segment. Select a bar to open the event." Rows = segments, columns = Jan–Dec with month grid lines; bars positioned by day of year (`left = doy(start)/365`, `width = (doy(end)-doy(start)+1)/365`, min width), stacked into lanes when they overlap; bar color = segment color; striped = dates to confirm; orange outline = you're going; double ring = media partner. Hover/focus tooltip "{name} · {dates} · {city}". Each bar is a link/button to the event. Legend with all four states. Horizontal scroll on narrow screens (min inner width 860px).

**My events**: H1 "My 2027 events", "{N} events on your list, {first name}", **"Add to my calendar (.ics)"** button (downloads one .ics with all saved events), month-grouped list; empty state linking to the top 10 guide and All events.

**Event detail** (two-column, sticky left sidebar):
- Sidebar: poster (with media partner badge), "Who's going" box (total + breakdown by role group; "No one yet…" copy when zero), sponsored ad (sidebar variant).
- Main: breadcrumb (Explore / {Segment}), chips (segment, format, "Dates to confirm", media partner), H1, facts (date with "Starts in N days" / "Starts tomorrow" / "Happening now" / "This event has ended"; venue + place or "Venue to be announced"; organizer).
- Media partner only: partner banner with logo icon ("Construction Owners is the official media partner of {event} 2027") and a sticky section nav (Overview / News feed / From the event floor / Media gallery, with counts, active section tracked on scroll).
- "Planning to attend?" box: going button, "Download event guide", "Official site" (if URL), "Read our coverage" (if coverage URL).
- "Get updates about this event" box: email + Subscribe (no profile needed); shows "You're subscribed…" once done (track per browser in localStorage plus server record).
- About the event.
- Media partner hub sections: News feed (newest first, first item as lead story; external links to the article; "More news on ConstructionOwners.com →"; "Live" pulse badge while the event is happening), From the event floor (feature video + side list + grid; click opens lightbox with YouTube/Vimeo iframe or mp4; "Interview video coming soon" placeholder when no embed), Media gallery (masonry grid with wide/tall tiles, captions on hover/focus, lightbox with prev/next and arrow keys). Empty states as in the reference.
- Who you'll meet, At a glance table (Format, Trade focus, Exhibit floor, Labor model, Date status, Media partner), Featured in (chips for every guide containing the event + "Events in {State}"), More {segment} events (up to 6 tiles).

**Footer**: heading "Explore construction events"; columns Popular guides (guides flagged for footer), By segment, By state and province (admin-selected list), By city (admin-selected list); logo; disclaimer text from the reference (listings sources, "Dates to confirm" warning, how names/company/role are used, names never shown publicly).

**Profile dialog** (shadcn Dialog styled like the reference): title "Tell us who you are", subtitle "You only need to do this once.", fields Full name, Work email, Company, Your role (Owner or CEO / CFO or controller / Operations or field leader / Payroll or HR / Project manager / Vendor or partner / Other), Field employees (Prefer not to say / 1–24 / 25–99 / 100–249 / 250–999 / 1,000+), Main segment, checkbox "Send me updates about the events I pick" (checked), error text "Add your name, a work email, your company and your role to continue.", buttons Cancel / Continue. Required: name, valid email, company, role. Opens whenever a gated action ("I'm going", "Download event guide") is taken without a profile; the original action continues after a successful submit.

### 4b. Admin dashboard (Payload, `/admin`, client team only)

| Group | Screens |
|---|---|
| Content | Events (with Media hub tab), Segments, Regions, Cities, Guides, Media |
| Homepage | Home settings (global), Sponsors |
| Leads | Visitors, RSVPs, Event subscriptions, Guide downloads, Email log (read-only for editors) |
| Insights | Custom admin view: going count per event broken down by role and company size, guide downloads, subscriptions; CSV export |
| Site settings | SEO defaults (global), Page SEO, Redirects, Admin users |

---

## 5. Data model (Payload)

Config: `src/payload.config.ts`; collections in `src/collections/`; globals in `src/globals/`.

**segments**: `label` (text, required), `slug` (unique), `description` (textarea), `color` (hex, required), `lightBackground` (checkbox → dark text on the color, e.g. electrical), `icon` (select: general | electrical | mechanical | concrete | roofing | civil | interiors | fire | finance), `sortOrder`, SEO.

**regions**: `code` (e.g. `NV`, `ON`), `name`, `country` (US | CA), `slug` (unique, from name), SEO. Seed all US states and Canadian provinces/territories.

**cities**: `name`, `slug` (unique), `region` (→ regions), `tip` (textarea, e.g. Las Vegas hotel tip), SEO.

**events** (drafts enabled):
- Basics: `name`, `slug` (unique), `startDate`, `endDate`, `datesConfirmed` (checkbox; false = "Dates to confirm"), `status` (scheduled | cancelled)
- Place: `city` (→ cities), `region` (→ regions), `venue` (text; empty = "Venue to be announced")
- Classification: `segment` (→ segments, required; one primary segment per event, as in the reference), `tradeFocus` (text), `format` (text), `audience` (text, "Who you'll meet"), `exhibitFloor` (text), `laborModel` (text)
- Links: `organizer` (text), `websiteUrl` (text), `coverageUrl` (text)
- Media partner: `partnerType` (select: none | partner | coverage)
- Content: `about` (textarea or richText), `image` (upload, optional)
- **Media hub tab** (shown when `partnerType = partner`): `hubBlurb` (textarea); `news` (array: `date`, `tag`, `title`, `excerpt`, `url`); `videos` (array: `title`, `who`, `duration`, `embedUrl` (YouTube/Vimeo embed or .mp4), `thumbnail` (upload)); `gallery` (array: `caption`, `image` (upload), `size` (select: normal | wide | tall))
- `notifyAttendees` (checkbox, default true; admin toggle to suppress update emails for a save)
- SEO; hooks in section 7

**guides**: `title`, `slug`, `linkLabel` (footer text), `tag` (chip text on event pages), `intro`, `ranked` (checkbox), `events` (→ events, hasMany, ordered), `showInFooter` (checkbox), `isHomepageTop10` (checkbox, only one), SEO.

**sponsors**: `name`, `wordmark` (text, e.g. "Lumber"), `headline`, `body`, `ctaLabel`, `url`, `placements` (multi-select: home | listing | event-sidebar), `active`, `startDate`, `endDate`. Render a "Sponsored" label; links open in a new tab with `rel="noopener sponsored"`.

**Global home-settings**: `heroEvent` (→ events, "Most anticipated"), `heroBadge` (text), `quickLinks` (array: label + internal path), `footerStates` (→ regions, hasMany), `footerCities` (→ cities, hasMany).

**pages** (SEO for static routes `/`, `/events`, `/calendar`, `/my-events`): `title`, `route`, SEO.

**media**: upload collection (Vercel Blob), `alt` (required).

**visitors**: `email` (unique, lowercase), `fullName`, `company`, `role` (select with the 7 roles), `fieldEmployees` (select with the 6 sizes), `mainSegment` (→ segments), `emailOptIn`, `optInAt`, `unsubscribeToken` (hidden), `emailStatus` (ok | bounced | unsubscribed). Admin-only access.

**rsvps**: `visitor` (→ visitors), `event` (→ events); one per visitor per event. Admin-only access.

**event-subscriptions**: `email`, `event` (→ events), `visitor` (→ visitors, optional, linked when the email matches), `unsubscribeToken`, `active`. One per email per event.

**guide-downloads**: `visitor`, `event`, `createdAt`.

**email-log**: `visitor` or `email`, `event`, `type` (confirmation | reminder_14d (no longer sent) | reminder_2d | update | subscribe_confirm), `changeKey`, `resendId`, `status` (sent | bounced | complained), `sentAt`; no duplicate sends for the same recipient + event + type (+ changeKey).

**users**: admins (Payload auth; roles admin | editor).

**Global site-settings**: site name, title template, default meta, organization info for JSON-LD, footer disclaimer text.

Plugins:
- `seoPlugin`: collections `events`, `segments`, `regions`, `cities`, `guides`, `pages`; global `site-settings`; `uploadsCollection: 'media'`; `tabbedUI: true`; `generateTitle` / `generateDescription` / `generateURL` using the templates in section 8; extra fields via `fields: ({ defaultFields }) => [...]`: `canonicalURL`, `noindex`, `includeInSitemap` (default true).
- `redirectsPlugin`: collections `events`, `segments`, `regions`, `cities`, `guides`; `redirectTypes: ['301', '302']`.
- `vercelBlobStorage`: `collections: { media: true }`.

**Seed** (`src/seed/`, re-runnable, upsert by slug/code): copy the prototype's data constants into typed seed files and map them:

| Reference | Payload |
|---|---|
| `EVENTS[].id` | `events.slug` |
| `n`, `s`, `e` | `name`, `startDate`, `endDate` |
| `city` | `cities` (create if missing) |
| `reg` + `ctry` | `regions` (code + country) |
| `venue` | `venue` (leave empty when it equals "City, ST") |
| `org`, `fmt`, `aud`, `expo`, `labor`, `seg` | `organizer`, `format`, `audience`, `exhibitFloor`, `laborModel`, `tradeFocus` |
| `g` | `segment` |
| `st` (`c`/`v`) | `datesConfirmed` true/false |
| `url` | `websiteUrl`, except a constructionowners.com URL on a `co:"coverage"` event → `coverageUrl` |
| `co` | `partnerType` (`partner` / `coverage` / none) |
| `about` | `about` |
| `FEATURED[id]` | that event's Media hub tab (`blurb`, `news`, `floor` → `videos`, `gallery`) |
| `GROUPS` + CSS segment colors + `ICON` keys | `segments` |
| `GUIDES`, `TOP10` | `guides` (`must-attend-2027` flagged `isHomepageTop10`) |
| `CITY_TIPS` | `cities.tip` |
| `FOOT_CITIES`, `FOOT_STATES`, hero event, quick links | `home-settings` |
| Lumber ad (`adHTML`, `LUMBER_URL`) | `sponsors` entry |

Seed all 43 events, publish them, and create one admin user from env vars.

---

## 6. Data access layer

All page data goes through `src/lib/data.ts` (`server-only`); pages never call Payload directly. Include: `getEvents(filters)`, `getEventBySlug`, `getEventsBySegment`, `getEventsByRegion`, `getEventsByCity`, `getEventsByMonth`, `getGuide`, `getGuidesForEvent`, `getHomeData`, `getCalendarEvents`, `getRelatedEvents`, `getSegments`, `getRegionsWithCounts`, `getMonthCounts`, `getSponsor(placement)`, `getSiteSettings`, `getPageSeo`, `getGoingSummary(eventId)` (total + counts by role group), `getVisitorRsvpEventIds(visitorId)`.

Role groups for "Who's going": Owners (Owner or CEO), Finance leaders (CFO or controller, Payroll or HR), Operations (Operations or field leader, Project manager), Others (Vendor or partner, Other). Show "{N} going" plus the breakdown; never names.

---

## 7. Key flows

### 7a. "I'm going" + profile dialog
Files: `src/lib/validators.ts` (Zod `profileSchema`, `subscribeSchema`), `src/lib/visitor.ts` (cookie helpers), `src/app/(frontend)/actions/*.ts`, `GoingButton`, `ProfileDialog`.

1. Click "I'm going". If the `visitor_id` cookie exists, the server action saves the RSVP directly; otherwise open `ProfileDialog` and continue after submit.
2. `markGoing({ eventId, slug, profile?, website? })`: honeypot `website` field (silently succeed if filled); Zod re-validation on the server; upsert visitor by lowercase email (keep old RSVPs, set `optInAt` when opting in, generate `unsubscribeToken`); set cookie `visitor_id` (httpOnly, secure, sameSite lax, 1 year, path `/`); create RSVP if missing; `revalidatePath` for the event, its segment/state/city/month pages, `/calendar`, `/my-events`, `/events`, `/`; send confirmation email inside `after()` from `next/server` when the RSVP is new and the visitor opted in.
3. UI: `useOptimistic` flips the button to "✓ Going" (outlined) and updates the count; toast "Added {event} to My events". Clicking "✓ Going" removes it (`unmarkGoing`, toast "Removed from your events").

### 7b. Download event guide
`GET /api/events/[slug]/guide`: requires the visitor cookie (otherwise the client opens the profile dialog first). Generates a PDF with `@react-pdf/renderer` matching the prototype's guide content (kicker, name, dates + place, about, table of organizer/format/audience/exhibit floor/labor model/date status/official site, "Before you go" checklist, media partner note, "Prepared for {name}, {company}"), records a `guide-downloads` row, returns it as `{slug}-planning-guide.pdf`. Toast "Your planning guide is downloading".

### 7c. Subscribe to an event
`subscribeToEvent({ eventId, email, website? })`: Zod email check, honeypot, upsert `event-subscriptions`, link to a visitor if the email matches, send a short confirmation email with unsubscribe link, toast "You're subscribed. We'll email you about changes." Remember the subscription in localStorage to show the subscribed state.

### 7d. Emails (Resend + React Email)
Templates in `src/emails/`: `Confirmation`, `SubscribeConfirmation`, `Reminder`, `EventUpdate`, all in the brand style (Archivo fallback to Arial, navy/orange), each with event name, dates, location, official site button, "Add to calendar" link, "View my events" link (attendees only), unsubscribe link and `List-Unsubscribe` header. Recipients: visitors with `emailOptIn = true` and `emailStatus = ok`, plus active event subscribers (deduplicated by email). Every send writes `email-log`; never send the same recipient + event + type twice.

- **Reminders**: `vercel.json` cron `0 14 * * *` → `GET /api/cron/reminders` (requires `Authorization: Bearer ${CRON_SECRET}`); published, scheduled events with `datesConfirmed = true` starting in exactly 2 days; send in batches.
- **Updates**: `afterChange` on events when a published event changes `startDate`, `endDate`, `datesConfirmed` (false → true), `venue`, `city` or `status` (→ cancelled) and `notifyAttendees` is true; subject names the change ("Dates confirmed", "Date change", "Location update", "Cancelled"). Content-only edits send nothing.
- **Unsubscribe**: `/unsubscribe?token=…` handles both visitor and subscription tokens (signed with `UNSUBSCRIBE_SECRET`); RSVPs stay.
- **Bounces/complaints**: `POST /api/webhooks/resend` (verify signature) updates `emailStatus` and the log.

### 7e. Calendar files
- `GET /api/events/[slug]/ics` → single-event .ics.
- `GET /api/my-events/ics` → all of the visitor's saved events (all-day events, `DTEND` = day after end date), filename `my-2027-construction-events.ics`.

### 7f. Revalidation and slugs
- `afterChange`/`afterDelete` on events, segments, regions, cities, guides, sponsors, home-settings, pages and site-settings revalidate every affected route.
- On slug change (events, segments, regions, cities, guides) create a 301 redirect from the old path.

### 7g. Insights (admin)
Custom Payload admin view at `/admin/insights`: table of events with total going, counts by role group and by company size, guide downloads, subscribers; filter by segment/month; CSV export. Admin/editor only.

---

## 8. SEO

- `generateMetadata` on every route, resolving **custom SEO field → auto template → site-settings default** via `resolveSeo()` in `src/lib/seo.ts`.
- Auto templates (match the prototype's page titles): event `{name} | Construction Owners Events`; segment `{Segment} events in 2027`; state `Construction events in {State}, 2027`; city `{City} construction events and trade shows, 2027`; month `Construction events in {Month} 2027`; guide = guide title; home "Construction Owners Events 2027 | Find construction events worth the trip". Descriptions from intro/about text; home description from the reference `<meta name="description">`.
- Root layout: `metadataBase`, `title.template` "%s | Construction Owners Events".
- Canonicals everywhere; `/events?…` filter URLs canonical to `/events`; honor `noindex`.
- `app/sitemap.ts`: home, static pages, published events, and segment/state/city/month/guide pages that have events; `lastModified` from `updatedAt`; respects `includeInSitemap`/`noindex`.
- `app/robots.ts`: disallow `/admin`, `/my-events`, `/api/`; link the sitemap.
- JSON-LD: `Event` on event pages (name, startDate, endDate, eventStatus incl. cancelled, eventAttendanceMode offline, location with address, organizer, url, image); `ItemList` on guide pages (ranked order); `BreadcrumbList` on listing pages; `Organization` + `WebSite` (with SearchAction to `/events?q=`) in the layout.
- OG images: `opengraph-image.tsx` for events using `next/og`, rendering the Poster design (segment color, month/day, name, city, logo) when no image is uploaded.
- Missing slugs: look up `redirects` for the requested path → `permanentRedirect`/`redirect`; else `notFound()`.

---

## 9. Build phases

### Phase 1: Frontend with seed data from the reference (no database yet)
1. Scaffold with `create-payload-app`; add Tailwind and shadcn/ui; port design tokens, Archivo font, icons and logos (section 3).
2. Move the reference's data constants into typed files under `src/data/` and implement `src/lib/data.ts` against them with the final function signatures.
3. Build every public page and component in section 4a to match `design/reference-ui.html` visually and behaviorally (desktop and mobile), including calendar, event hub, lightbox, filters and footer.
4. Profile dialog, "I'm going", subscribe and My events working against **localStorage** for now (as the prototype does); guide download can be a stub.
5. Deploy a Vercel preview. Do a side-by-side visual check of each page against the reference and list any intentional differences.

**CHECKPOINT 1**: stop and give me the preview URL.

### Phase 2: Backend
1. Payload config: Neon (`DATABASE_URL`), all collections/globals in section 5, plugins, Vercel Blob, Resend adapter, admin roles, admin groups.
2. Migrations; seed script with the mapping table; verify all 43 events and the partner hub content appear in admin.
3. Switch `src/lib/data.ts` to Payload's Local API (pages unchanged).
4. Real flows 7a, 7c, 7e, 7f; "Who's going" from the database; calendar "You're going" from the cookie.

**CHECKPOINT 2**: stop; I will test admin editing and the flows on preview.

### Phase 3: Guide PDF, email, insights, SEO
1. Flow 7b (PDF), 7d (emails, cron, unsubscribe, webhook), 7g (Insights view).
2. Everything in section 8.

**CHECKPOINT 3**: stop for review.

### Phase 4: QA + launch prep
- Lighthouse 90+ (Performance, SEO, Accessibility) on home, event page, calendar, mobile.
- Validate Event and ItemList JSON-LD (Rich Results Test format).
- Test: incognito going flow, gated guide download, repeat RSVP, cookie cleared then same email (picks restored), subscribe without profile, validation errors, honeypots, unsubscribe (both token types), cron with/without secret, update email on date change, no email on content-only edit, sponsor placement toggles, media partner hub with and without content.
- Keyboard and screen reader pass: dialog focus trap, calendar bars, lightbox arrows, hub nav.
- `README.md`: setup, env vars, scripts, seeding, deploy, how the client adds an event, a guide, partner coverage and a sponsor.

---

## 10. Environment variables

```
DATABASE_URL=            # Neon (Vercel Marketplace integration)
PAYLOAD_SECRET=
NEXT_PUBLIC_SITE_URL=    # e.g. https://events.constructionowners.com
BLOB_READ_WRITE_TOKEN=   # Vercel Blob
RESEND_API_KEY=
EMAIL_FROM=              # e.g. events@constructionowners.com
RESEND_WEBHOOK_SECRET=
CRON_SECRET=
UNSUBSCRIBE_SECRET=
SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=
```

Provide `.env.example`. Secrets and database access stay server-side.

---

## 11. Quality bar

- TypeScript strict; use Payload's generated `payload-types.ts`; `server-only` on server modules.
- Accessible: skip link, labels on every field, visible focus, keyboard-usable dialog/calendar/lightbox, color never the only signal (striped/outlined bars plus legend text, "Dates to confirm" chip).
- Visitor names and emails never shown publicly; only counts and role breakdowns.
- Embedded videos load only when opened (no iframes on page load); images lazy-loaded with `next/image`.
- If something here conflicts with how the current Payload or Next.js release works, tell me and propose the closest equivalent instead of guessing.

Start with Phase 1. Before writing code, reply with a short plan of the files you will create in Phase 1 and any questions that block you.
