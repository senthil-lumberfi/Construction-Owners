# Localization (US / Canada): progress

Internal working notes for the `localization` branch. Not a client document (the
client-facing guide is `docs/localization.md`).

Spec: `design/prompt-localization-us-ca.md` (kept in the main project folder, untracked).
Re-read this file and the spec at the start of every phase.

Last updated: 2026-12-09, after the localization database was reset from main and the Canada preview was restored on main's event import. **Parked** until you say otherwise.

## Where things are

- Branch: `localization`, in the worktree `construction-events-localization`. The main
  folder, `main`, Production and the main database are never touched.
- Preview: https://construction-events-git-localization-nimesh23.vercel.app
- `main` tip at the last merge: `522ae89` (event import: undated events, several
  segments, event types, segment "Show on homepage"; merged on 2026-12-09, see below).
  Before that: `4148f4f` (homepage banner in Home settings, `9cd06ca`), `4152134` (Home banners, `d949a14`) and
  `d4baab0` (start of Phase 7, `59ca482`).
- Nothing is merged into `main`, no PR is open and nothing is deployed to Production.
  All of that waits for an explicit OK. The steps are in `docs/merge-plan.md`.
- **Status: parked.** Phases 1 to 7 and the follow-ups below are done and pushed; the
  preview is ready for the client review. No further work until you say so.

## Database host check

Preview and local share the Neon branch made for localization (decided 2026-12-07; no
separate branches).

- Run: `node --env-file=.env.local scripts/check-db-host.mjs`. It prints only the host
  name, never the connection string or password.
- Localization host must start with `ep-damp-recipe-bcik0l85` (the pooled host has
  `-pooler`).
- Main database host is `ep-rough-field-bc11u8x7`. If the check shows that, or anything
  other than the localization host, stop: no migrations, no writes.
- The same script runs first in `vercel-build`, so a localization build fails rather than
  migrate the wrong database.

## Phases done

### Phase 1: data model

| Commit    | What                                                                                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `5601717` | Locale, country and availability helpers                                                                                                                                             |
| `0b131f8` | Payload localization (US default, Canada falls back to US), "Available in" and "Show on", required text per locale, slugs unique per locale with 301s, both locales publish together |
| `6f710b9` | Migration: existing content moved into the US locale, every item US-only (hand-edited)                                                                                               |
| `d571fa8` | DB host guard in `vercel-build` (remove before merge)                                                                                                                                |

### Phase 2: routing and UI

| Commit    | What                                                           |
| --------- | -------------------------------------------------------------- |
| `bf918df` | next-intl routing; Canada under `/ca`; no automatic redirects  |
| `0057131` | Path, route and static-param helpers                           |
| `f213f35` | Content filtered per site                                      |
| `22132ae` | UI text moved into messages; Canadian wording in `ca.json`     |
| `34c7a94` | Banners per site                                               |
| `6b68851` | US / CA switcher and the "Visiting from Canada" suggestion bar |
| `b3879b6` | Site passed to the visitor, guide and calendar APIs            |
| `886f4f1` | CAD, metric and spelling help in the admin                     |
| `f2953e0` | Every page per site, Show on, other-site 404 with a link       |

### Between Phases 2 and 3: preview fixes and Webflow-style inheritance

| Commit    | What                                                   |
| --------- | ------------------------------------------------------ |
| `f4aa50b` | Trust the preview's own address                        |
| `74637e8` | Note when the Canada text isn't shown                  |
| `fb925d6` | Canada inherits US values until edited ("Reset to US") |
| `8a3ef94` | Canada keeps the US slug unless edited                 |
| `adb050c` | New items default to both sites, with help text        |

### Phase 3: leads, emails, consent

| Commit    | What                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `d96b64e` | Site stored on leads (migration `20261207_074142_phase3_lead_locales`)                                                         |
| `50865a7` | Site on sign-ups, Canada alert consent, leftover text translated                                                               |
| `9986476` | My events across both sites, .ics links per site                                                                               |
| `dcc50b7` | Emails in each recipient's locale; preview guard                                                                               |
| `40fb3af` | Unique-index errors detected (`src/lib/unique-error.ts`)                                                                       |
| `7c26d57` | Visitor consent fields and skipped email statuses (migration `20261207_082223_phase3_optin_consent_skipped_emails`, safe down) |
| `e9b95a9` | Canada profile opt-in unticked, consent stored; restoring a profile keeps the stored opt-in                                    |
| `7aeb6c8` | Skipped emails written to the email log                                                                                        |

### Phase 4: SEO

| Commit    | What                                                                                                       |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| `d3c5e24` | 404 returned 500 (regression from Phase 3): not-found metadata static again                                |
| `20f11af` | Link-preview card per site (`/api/og`, signed), localized event OG image                                   |
| `48f6bf5` | Absolute canonicals, hreflang (en-US / en-CA / x-default), sitemap with alternates from one indexable list |
| `7d94c66` | Event JSON-LD `inLanguage`; Canada SEO tip in the admin help                                               |

Verified on the preview: canonicals absolute; hreflang pairs with x-default and a one-site
page carries only its own tag; sitemap 135 URLs (28 Canada, 40 with alternates); OG
images 200 `image/png`, tampered or other-locale signatures 404; event JSON-LD has
`inLanguage` and the right country; robots.txt unchanged.

### Phase 5: other integrations

| Commit    | What                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `86c8db3` | "How Canada works" note above the admin dashboard                                                                                     |
| `ad8b0fb` | "Duplicate as Canada event" in the event sidebar (`POST /api/events/:id/duplicate-canada`, rules in `src/lib/canada-copy.ts`)         |
| `a5ded91` | Deleting an item drops redirects to every locale's address (found by the revalidation test: a separate Canada slug kept its redirect) |
| `cafc32f` | Payload types regenerated for the Phase 4 help text                                                                                   |

- **Webflow news sync:** doesn't exist (no news collection or sync), skipped. If it's
  built later, add a US / Canada / both tag field and filter on it.
- **Cron reminders:** re-checked, no change needed. Each recipient's locale comes from
  their RSVP or subscription; text, links and footer follow it, and an event taken off
  that site links to the other site.
- **Revalidation:** tested on the preview with a `test-reval` event made and edited
  through the preview's API (temporary admin): a US edit updated both `/events/…` and
  `/ca/events/…` (Canada inheriting); a Canada edit updated only `/ca`; a Canada slug
  change redirected the old `/ca` address only; a US slug change redirected the old US
  address only. Rerun after deploying `a5ded91`: no redirect left after the delete.
- **Admin on the preview** (`8f49bb8`): the dashboard shows "How Canada works"; "Duplicate
  as Canada event" refuses signed-out requests, makes a Canada-only draft
  `src-convention-canada` that opens in the admin and isn't public (404). Copy deleted.
- Redirects answer **308**, not 301 (`permanentRedirect()` in `src/lib/redirects.ts`,
  same as on `main`). Google treats both as permanent. Left as is.
- "Duplicate as Canada event" tested on the localization DB through the real handler
  (19 checks): staff only, Canada text = US text, `<slug>-canada` (then `-canada-2`),
  Canada only, draft, no gallery, news and videos copied, not featured, no custom
  canonical, US locale empty, source unchanged, refused for Canada-only events, no RSVPs,
  subscribers or redirects added. Copies deleted.
- The Canada copy keeps the US city and state, so the sidebar shows the cross-link warning
  until a Canadian city and province are picked (intended: the editor changes them).

### Phase 6: documentation

| Commit    | What                                                                                   |
| --------- | -------------------------------------------------------------------------------------- |
| `cbc342d` | `docs/localization.md` (client guide) and item 24 in `docs/differences-from-design.md` |

### Phase 7: test, then push

| Commit    | What                                                                                                       |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| `59ca482` | Merge `origin/main` `d4baab0` (duplicate detection, opt-in kept on restore)                                |
| `9eb34cd` | Home quick links follow their item to each site; dropped where the item isn't available (found by check 6) |

Merge conflicts (3), all resolved toward the localization behaviour:

- `actions/visitor.ts`: uses main's `optInFields` helper (and its tests). Canada keeps its
  extra rule: a restored profile with nothing stored stays opted out, and CASL consent is
  recorded only on a typed Canada opt-in, never on a restore.
- `VisitorProvider.tsx`: `restore: true` plus the site's locale.
- `email.tsx`: kept `claimLog`, which already used `isUniqueError`. `unique-error.ts`
  and its test were identical on both sides.
- `main` has no new migrations; the three localization migrations still run after main's 17.

Fixtures (localization DB, Local API, all named `test-*`, no media uploaded): a US-only
event, a Canada-only event made in the Canada locale only (Toronto, Ontario, linked to a
US-only segment), an event on both sites with its own Canada title and slug and the
gallery hidden on Canada, a both-sites event with no Canada text, a Canada-only and a
both-sites banner, Home "Show on" changed for the test. Edits that need revalidation went
through the running server's REST API as a temporary admin, like an editor's save.

The spec's 15 checks, on a production build (`next start`) against the localization DB:

1. US-only event: 200 on US; `/ca` 404 shows "This is listed on our US site" with the link; only `en-US` hreflang. **Pass**
2. Canada-only event (no US fields): 200 on `/ca`; US 404 links to `/ca/...`; only `en-CA`. **Pass**
3. Both sites, own Canada title and slug: both URLs, hreflang pair plus x-default, per-locale canonicals, the switcher jumps between them (and to `/ca` for a US-only item). **Pass**
4. Empty Canada fields show the US text. **Pass**
5. `/ca/provinces/ontario` lists the Toronto event and names the city; `/ca/cities/test-toronto` works; `/states/ontario` and `/cities/test-toronto` 404. **Pass**
6. Segments Canada-only and Months US-only on Home; gallery shown on US, hidden on Canada (no Photos tab). **Pass**. Found a bug: Canada inherited the US quick links and `/ca/cities/las-vegas` was a 404. Fixed in `9eb34cd`.
7. Banner rotation: US = Lumber + both banner; Canada = Canada-only + both, no Lumber. **Pass**
8. RSVP on `/ca` with the opt-in ticked: the real email (fetched back from Resend) has the Canada title and only `/ca` links (event, `.ics?locale=ca`, My events, unsubscribe); My events lists both sites with "Site: Canada" / "Site: US" tags; un-going shows the reason dialog and the Undo toast, cancellation stored. **Pass**
9. Canada alert: consent box unticked, refused without it, stored with time and `ca-alerts-2026-12` (country empty locally, no Vercel header); no box on US. **Pass**
10. Slug change per locale: old Canada slug 308 on `/ca` only, old US slug 308 on US only, no cross-site redirect; the old inherited Canada address also redirects on `/ca`. **Pass**
11. Breadcrumbs: visible trail and BreadcrumbList match, with each site's names and URLs (e.g. Home › Ontario › test-toronto on `/ca`). **Pass**
12. Sitemap 142 URLs (32 Canada, 44 with alternates) with the fixtures; samples correct; Canada event JSON-LD `inLanguage` en-CA. **Pass**
13. Geo bar with a mocked CA header on US: shown, links to the switcher, close remembered, no redirect; none on `/ca`; US header on `/ca` shows "Visiting from the US?". **Pass**
14. Admin: the Canada-only event's sidebar warned (since replaced by the warning under the field) "The segment 'test-us-segment' isn't available in Canada…"; the Canada page doesn't link the segment. **Pass**
15. US pages (14 pages × 1280 and 390, after the fixtures were deleted): pixel-identical to the Phase 2 snapshot; only differences are Phase 4's hreflang and `inLanguage`. Against the pre-localization snapshot: the planned switcher and content changes only (Canadian provinces Canada-only on this DB). **Pass**

Also checked:

- Real admin (local): "How Canada works" on the dashboard; "Duplicate as Canada event"
  opens the new Canada draft (`<slug>-canada`, Canada only, draft); copy deleted.
- No horizontal overflow at 390 or 1280 on 12 Canada and US pages; screenshots reviewed.
- Lint 0 errors (warnings only in the untracked scratch folder), typecheck, 97 unit
  tests and `next build` pass.
- `/events` is dynamic (`?q=`), so Next 16 streams its `<title>` and hreflang into the
  body for browsers and Googlebot; Bingbot and Facebook get them in `<head>`. Documented
  Next behaviour, left as is.
- `robots.txt`: the US rules are unchanged; `/ca/my-events` and `/ca/unsubscribe` were
  added in Phase 2 (the Phase 4 note "unchanged" meant no other change).
- `scripts/db-counts.mjs`: read-only row counts and compare, for the merge.

Row counts: before and after Phase 7 every one of the 67 tables is identical (events 43,
guides 7, segments 10, regions 64, cities 26, media 5, banners 1, visitors 2, rsvps 4,
rsvp_cancellations 2, event_subscriptions 0, guide_downloads 3, email_log 0, users 1,
redirects 0, `_events_v` 83). The test redirects were removed by the delete hook; the
temporary admin's leftover preference row was deleted.

### Since Phase 7: summary

| Commit    | What                                                                                                                                           |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `321f12f` | Warning under every picker (and Home quick link) whose item isn't on the edited site; `/ca` hero falls back to the first featured Canada event |
| `37209c8` | Sidebar link list removed (field warnings replace it); hero warning under the "Inherited from US" tag                                          |
| `674c131` | `scripts/canada-content.mjs`: Phase 2 Canada content change, plus `--with-home`                                                                |
| `f27d3a7` | `--with-home` also removes cities and states that aren't on the US site from the US featured cities and footer states; applied here            |

- **Picker warnings:** "⚠ X isn't on the Canada site, so this is hidden on /ca. Pick a
  Canadian item or tick Canada on that event." (and the US version for Canada-only
  items), under Home hero, featured cities, footer states, quick links; guide segments,
  states and pinned events; event city, state and segment; city state.
- **Hero:** on `/ca`, a hero event not on Canada falls back to the first featured Canada
  event; none only if there's none. On this DB Canada now has its own pick (BUILDEX
  Vancouver), because featuring BUILDEX would also have changed the US home.
- **Home content (localization DB):** Canada locale filled in; the US lists no longer
  hold Canada-only items. The US home output is unchanged throughout.
- **Script:** `npx payload run scripts/canada-content.mjs -- [--with-home] [--apply --host=<db host prefix>]`
  - always: provinces Canada only; cities follow their province or state; events in
    Canada on both sites;
  - `--with-home`, Canada locale: hero BUILDEX Vancouver, featured cities and footer
    provinces with published Canada events (most events first), 4 Canada quick links
    (each only if its page exists);
  - `--with-home`, US locale: removes cities and states not on the US site from the US
    featured cities and footer states; US hero and quick links untouched (checked after
    saving);
  - dry run by default; `--apply` needs a matching `--host`; the `--` is needed or
    `payload run` drops the flags.

### After Phase 7: picker warnings and the Canada hero

| Commit    | What                                                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `321f12f` | Warning under every picker whose item isn't on the edited site; Home quick links too (`/api/link-check`, staff only); `/ca` hero falls back to the first featured Canada event |

Reported: Home settings in Canada showed "Inherited from US: World of Concrete 2027", a
US-only event, and `/ca` hid the hero without saying why.

- `src/plugins/link-availability.ts` adds `LinkAvailability` under every relationship to
  a collection with "Available in", in those collections and the globals: Home hero
  event, featured cities, footer states; guide segments, states and pinned events; event
  city, state and segment; city state. Records (visitors, RSVPs, email log) get none.
  It warns only when the item being edited is itself on that site. Wording in
  `src/lib/link-warning.ts` (7 unit tests).
- Quick links (typed paths) ask `/api/link-check`, which uses the homepage's
  `sitePathFor`, so the warning matches what the site does (403 when signed out).
- Hero: on non-US sites, a hero event not on that site is replaced by the first featured
  event on it (featured order, then date); no hero only if there's none. The US rule is
  unchanged. Help text updated; no schema change, no migration.

Tested on the preview (temporary admin, every edit reverted):

- Canada Home settings: the hero warning ("…so /ca shows the first featured Canadian
  event in the hero instead…"), plus quick links to US-only guides and Las Vegas, and
  the inherited US featured cities and footer states.
- US Home settings: warnings for Canada-only Vancouver, Mississauga, Ontario and British
  Columbia. "Canadian Roofing Expo 2027" in the US locale: Mississauga and Ontario.
- `/ca` had no hero (no featured Canada event). A Canada-only featured copy
  (`test-ca-hero-expo`, made with "Duplicate as Canada event") became the `/ca` hero;
  the US hero stayed World of Concrete. Picking it as Canada's own hero removed the
  warning; reverted (Canada stored empty again, inheriting). Copy deleted: no hero on
  `/ca` again.
- Counts identical before and after (67 tables); temporary admin and its preference
  removed.

### Canada home content for the client review

| Commit    | What                                                                                                                                |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `37209c8` | Sidebar link list removed (the field warnings replace it); hero warning now under the "Inherited from US" tag                       |
| `674c131` | `scripts/canada-content.mjs`: the Phase 2 Canada content change, plus `--with-home` (dry run by default; `--apply --host=<prefix>`) |

Featuring BUILDEX would also have added it to the US home (the flag is shared and
Canadian events are on both sites), so, as you chose, Canada picks its own hero instead
and no shared field changed.

Set on the localization DB (`--with-home --apply --host=ep-damp-recipe-bcik0l85`),
Home settings, **Canada locale only** (before: all inherited from the US):

- Hero event: BUILDEX Vancouver 2027 (id 10). Hero badge still inherits "Most anticipated".
- Featured cities: Mississauga, Vancouver, Edmonton, Niagara Falls (most Canada events first).
- Footer states: Ontario, British Columbia, Alberta.
- Quick links: All events in Canada → `/ca/events`; Ontario → `/ca/provinces/ontario`;
  British Columbia → `/ca/provinces/british-columbia`; Canadian Roofing Expo →
  `/ca/events/canadian-roofing-expo`.
- The Phase 2 part found nothing to change (already applied here).
- US values unchanged (hero World of Concrete, 11 cities, 9 states, 5 quick links,
  checked in the DB and by the script). Rows added: `home_settings_quick_links` 5 → 9,
  `home_settings_rels` 20 → 27; every other table the same.

Checked on the preview after the deploy:

- `/ca` at 1280 and 390: hero BUILDEX Vancouver, the 4 quick links, footer provinces
  and cities; every link returns 200.
- US home: identical to the snapshot taken before (head tags, JSON-LD, text, both widths).
- Admin, Canada Home settings: no warnings. US Home settings: 4 warnings, because the US
  featured cities and footer states include Canada-only Vancouver, Mississauga, Ontario
  and British Columbia (US values left as they are).
- Event editor: the sidebar list is gone; the field warnings remain.
- Temporary admin and its preference removed.

### US home lists cleaned up

Applied with `--with-home --apply --host=ep-damp-recipe-bcik0l85` (the Canada values were
set again, unchanged). Home settings, **US locale**:

- Featured cities: removed **Vancouver** and **Mississauga**. Now Las Vegas, Orlando, New
  Orleans, San Antonio, Chicago, Indianapolis, Fort Worth, Grapevine, Phoenix.
- Footer states: removed **Ontario** and **British Columbia**. Now Nevada, Texas,
  Florida, Louisiana, California, Illinois, Indiana.
- US hero (World of Concrete) and quick links unchanged (the script checked both).
- Only `home_settings_rels` changed (27 → 23).
- They were Canada-only, so the US site already left them out: the US home output is the
  same (checked on the preview: after the redeploy, `/` and `/ca` at 1280 and 390 are identical to the snapshots taken before: head tags, JSON-LD, text and every screenshot). The US Home settings no longer show warnings.

### PREVIEW_SITE_URL

`PREVIEW_SITE_URL` (set in Vercel for Preview → `localization` only) is the preview's own
address: on a preview it's used as the site URL (canonicals, OG, sitemap, emails,
Payload `serverURL`) and added to Payload's trusted csrf and cors origins, before the
branch and deployment URLs. A full URL or a bare host works. Ignored unless
`VERCEL_ENV=preview`, so Production is unchanged. Code: `src/lib/site-url.ts` (tests in
`site-url.test.ts`).

Checked on the preview (2026-12-08, value `https://construction-events-localization-ca.vercel.app`):

- On both preview domains, canonicals, `og:url`, the home OG image, `robots.txt` and the
  sitemap use that address.
- Signed-in API requests with that Origin are accepted; another site's Origin is refused.
- Admin UI save on that domain: logged in as a temporary admin, edited World of Concrete
  and clicked "Publish changes" twice. Both saves returned `PATCH /api/events/4 -> 200`
  ("Updated successfully").
  - The admin opens a US-only event in the US locale, so the test changed the **US** name
    for about a minute (no emails; the email log is empty for that hour). The second save
    put back the exact name.
  - The stored names are again US "World of Concrete 2027" and Canada `null` (inherited).
    `/events/world-of-concrete`, `/` and `/events` on both domains don't show the test name.
  - Event 4 has 2 more versions in its history.
  - The temporary admin was deleted (users 2 → 1).
- Event `og:image` (file-based `opengraph-image`) still uses the git branch domain on
  previews: Next.js uses `VERCEL_BRANCH_URL` for those on a Vercel preview and ignores
  `metadataBase` there. The image loads from both domains. Production uses `metadataBase`.

### Home banners (main `4152134`, merged in `d949a14`)

_Superseded: main removed Home banners in `4148f4f` (next section). Kept as history._

Main added Homepage → Home banners: the homepage spot rotates them, and falls back to
site-wide Banners when Home settings allows it. Merged, with the same US / Canada rules
as Banners:

- **Fields.** `bannerFields()` (main's shared field list) now has the localization
  changes Banners had: Canada wording and link (alt, logo text, headline, body, button
  label, link URL), "Available in" and its sidebar helper. Both list views show
  Available in. New Home banners start with both countries ticked.
- **Per site.** The homepage spot, `/api/home-banner-rotation/<locale>` and the browser
  rotation are per site. `/ca` shows only Home banners available in Canada (Canada
  wording), and falls back to the site-wide banners available in Canada.
  `/api/home-banner-rotation` stays as the US list for pages loaded before.
  "If no Home banner is active, show a site-wide banner instead" stays one switch for
  both sites (help text says so).
- **Pickers.** Home banners have no pickers to items with Available in (sponsor and
  media only), so no warning applies to them. The link-availability plugin covers them
  automatically if one is added.
- **Migration** `20261208_053716_home_banners_localization`, after main's
  `20261208_045255_home_banners` (main's files unchanged; the index runs in date order):
  - existing Home banners become US only, and their text moves into the US locale;
  - `down` copies the US text back.
  - Generated against the localization snapshot (the JSON next to it is the full
    schema; `migrate:create --skip-empty` finds no drift), SQL hand-edited.
- **Checks.**
  - Lint, typecheck, 109 tests and the build pass.
  - Up, then down, then up tested on a main-shaped test row inside a transaction that
    was rolled back.
  - Run on this database: only `home_banners*` (3 new tables) and `payload_migrations`
    (20 → 22) changed.

Tested on the preview (`PREVIEW_SITE_URL` domain) with test items only, through the
REST API as a temporary admin:

| Step          | Test items                                                                                         | `/` home spot      | `/ca` home spot                                         |
| ------------- | -------------------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------- |
| Before        | none (only the existing Lumber banner, US only)                                                    | Lumber (fallback)  | none                                                    |
| 1             | site-wide banner, Canada only; Home banner, US only; Home banner with no countries given, inactive | the US Home banner | the Canada site-wide banner (fallback; Lumber not used) |
| 2             | plus a Home banner, Canada only, written in Canada                                                 | the US Home banner | only the Canada Home banner, Canada text                |
| After cleanup | none                                                                                               | Lumber (fallback)  | none                                                    |

- The Home banner created without countries got `["us","ca"]` (the default). Inactive
  banners aren't listed.
- Chrome, 1280 and 390 px: `/` and `/ca` showed the expected banner each time.
- Admin: the Canada-only Home banner opens in the Canada locale ("Shown on the Canada
  site only"), fields marked "— Canada"; the list shows an Available in column.
- Cleanup:
  - 4 test items deleted; the temporary admin deleted (users 2 → 1);
  - its orphaned admin preferences removed, plus one left by the temporary admin of
    the `PREVIEW_SITE_URL` test (`payload_preferences` 23 → 22);
  - every other table's count is the same as before the test.
- Not tested on the preview: the fallback switch turned off (unchanged logic from main,
  covered by `src/lib/banners.test.ts`); it would have changed the shared Home settings.

### Homepage banner in Home settings (main `4148f4f`, merged in `9cd06ca`)

Main dropped the Home banners collection and moved the homepage ad into Home settings →
Homepage banner: Show on homepage (Hidden / Custom banner / Site-wide banners) and one
custom banner (the shared banner fields, optional dates, "Outside these dates, show
site-wide banners instead"). Followed here:

- **Home banners removed** with everything this branch had added to them: Available in,
  Canada wording, `/api/home-banner-rotation` and `/api/home-banner-rotation/<locale>`,
  the home source in the browser rotation. `BANNER_COLUMNS` is Banners-only again.
- **Per country, field by field.** Every Homepage banner field is localized: Canada can
  choose its own mode and its own banner; each field it leaves empty inherits the US
  one (the usual "Inherited from US" / "Edited for Canada" / "Reset to US"). In
  `bannerFields()`, the embedded (homepage) layout localizes every field; Banners keep
  their schema (only the wording is localized, as before).
- **Per site.** The homepage spot reads Home settings in the site's locale. "Site-wide
  banners" on `/ca` rotates the banners available in Canada (`/api/banner-rotation/ca`).
  The browser rotation keeps main's fixed-banner logic, with one list per site.
- **Admin fix.** The inheritance tag on a checkbox sat inside Payload's checkbox box,
  over its label. It's now on its own line under the checkbox (`LocaleInherit`; the
  localized checkboxes are the three homepage banner ones and SEO "Include in sitemap").
- **Migrations.**
  - `20261208_053716_home_banners_localization` (this branch's, never on Production)
    was rolled back on this database with its own `down` (`home_banners` was empty) and
    removed.
  - Main's `20261208_065354_homepage_banner_in_home_settings`: one addition. When
    banners are already localized (only this database, which ran the localization
    migration first), it copies the Lumber banner from the US locale. On main's schema
    it runs exactly as main's.
  - New `20261208_075545_homepage_banner_localization`: the homepage banner columns
    move from `home_settings` to `home_settings_locales`. Current values become the US
    values; Canada is cleared (Postgres writes the column defaults into existing rows),
    so it inherits everything. `down` copies the US values back. Generated against
    the localization snapshot, SQL hand-edited.
  - Tested first in a transaction that was rolled back: main's up, then up, down and up
    of the new one (US row = the Lumber text ad, Canada row empty each time).
  - Run on this database: `home_banners*` (3 empty tables) gone, `payload_migrations`
    22 → 23. Every other table's count unchanged.
- **Checks.** Lint (warnings only in untracked scratch scripts), typecheck, 110 tests and
  the build pass.

Tested on the preview (`PREVIEW_SITE_URL` domain) through the REST API as a temporary
admin. Only the Canada locale of the homepage banner was changed, plus one new test
banner:

| Step                                               | `/` homepage spot | `/ca` homepage spot                                         |
| -------------------------------------------------- | ----------------- | ----------------------------------------------------------- |
| Before                                             | Lumber (custom)   | Lumber (inherited from the US)                              |
| Canada: own headline, body, button, link           | Lumber            | the Canada banner (logo text "Lumber" still inherited)      |
| Canada: Site-wide banners, test banner Canada only | Lumber            | the Canada test banner (rotation of Canada banners only)    |
| Canada: Hidden                                     | Lumber            | no spot                                                     |
| Canada: Custom banner again                        | Lumber            | the Canada banner; mode stored empty again (same as the US) |
| After cleanup                                      | Lumber            | Lumber (inherited)                                          |

- Stored: the Canada row held only the fields changed for Canada (Banner type "Text ad"
  matched the US, so it stayed empty).
- Chrome, 1280 and 390 px: `/` and `/ca` showed the expected banner each time.
- Admin, Home settings in the Canada locale: tags on every homepage banner field
  (the checkbox fix was checked by applying the same CSS on the live page, then again
  after it was deployed, with a second temporary admin, also deleted).
- Cleanup: the test banner deleted; the Canada homepage banner fields set back to empty
  (all 16 checked in the database); the temporary admin and its admin preference
  deleted. Canada's other Home settings (hero, featured cities, footer provinces, quick
  links) unchanged; every table's count is the same as before the test.

### Database reset from main, event import merged (main `522ae89`)

You reset the Neon localization branch from main: a plain copy of main's database (358
events, 117 of them imported in Canadian provinces) without the localization schema.

Code (merge of `origin/main`, 27 files in conflict, resolved on the localization side):

- Undated events, no city or state, several segments, Event types and the segment
  "Show on homepage" work on both sites. Main's changes were redone in this branch's
  per-site code: locale date formats, site routes, per-site emails and calendar files,
  per-site JSON-LD, sitemap via `indexable`.
- New wording is in `messages/us.json` and `messages/ca.json` (same English for
  both): "Event type", "Dates to be announced", "Check back soon", "To be announced…",
  "Location TBA" (calendar tip), and the email texts for undated events and unknown
  places. Poster "Dates / TBA" and the month-group heading use main's constants.
- Per country (localized): the events' **Timing note** and **event type names** (and
  their slugs, like every slug). Shared: dates, city, state, segments, event type,
  "Show on homepage". `tradeFocus`, `audience`, `organizer` and `about` stay localized and
  are no longer required, as on main.
- The All events segment filter lists every segment of the site's events (an event
  matches any of its segments).

Migrations:

- `payload migrate` runs pending files in file-name order. On this database main's 21
  had run, so the five of this branch ran after them, as they will on Production:
  `152824`, `074142`, `082223`, `075545`, and the new
  `20261209_101500_import_schema_localization` (event type name and slug, and the Timing
  note, to locale tables; current values become US). Hand-written: `migrate:create` stops
  on its rename questions without a terminal. Its snapshot was generated from the config
  and `generateMigration(snapshot, config)` returns no statements.
- Tested first in one transaction that was rolled back: all five up, then the database
  schema compared with the snapshot (every table, column, nullability, index and
  foreign key: no differences), then `101500` down and up again (no differences).
- Main's `065354` keeps this branch's change (US locale copy when banners are already
  localized); it only matters on a fresh database, where files run by name.
- Run here: `payload_migrations` 21 → 26; every existing table kept its row count; the
  new `*_locales` and `*_available_in` tables have one US row per item (events 358,
  event types 11, …).

Canada content (`scripts/canada-content.mjs`, rules updated):

- Provinces and territories: Canada only (13). Cities: same as their province (33
  Canadian cities Canada only).
- Segments: US and Canada (all 18, "Test Segment" from main's data included).
- Events in Canada (by province, or by city when the province is empty): the six
  original Canadian events (BUILDEX Vancouver, Canadian Roofing Expo, Canadian Concrete
  Expo, CCA Annual Conference, Alberta Equipment Expo, Payroll University) US and
  Canada; the 117 imported ones Canada only. Other events: US (235, including the 52
  with no city or state).
- Home settings, Canada locale: hero BUILDEX Vancouver; featured cities (as many as the
  US home has, 11, most Canada events first): Toronto, Calgary, Vancouver, Ottawa,
  Montréal, Edmonton, Mississauga, Winnipeg, Halifax, Niagara Falls, Québec City; footer
  provinces (10, most events first): Ontario, British Columbia, Alberta, Quebec,
  Manitoba, Nova Scotia, Saskatchewan, New Brunswick, Newfoundland and Labrador, Prince
  Edward Island; the 4 Canada quick links.
- Home settings, US locale: Vancouver and Mississauga removed from the featured cities,
  Ontario and British Columbia from the footer states (Canada only now; the US site
  leaves them out either way). US hero and quick links unchanged.

Applied with `--with-home --apply --host=ep-damp-recipe-bcik0l85` (194 changes; the
script confirmed the US hero and quick links unchanged and the US lists as planned).
Row changes: one new version per changed event (`_events_v` 415 → 538, 123 events);
`events_available_in` 358 → 364 (241 US, 123 Canada), `segments_available_in` 18 → 36,
Home settings Canada row and lists (`home_settings_rels` 20 → 37, quick links 5 → 9).
Nothing else changed; no emails (availability isn't a notifying change).

Checks: lint, typecheck, 119 tests and the build pass.

Checked on the preview (`construction-events-localization-ca.vercel.app`, deploy of
`d26f058`), Chrome at 1280 and 390:

- **US home vs Production** (`construction-events.vercel.app`), text and links: same
  title, hero (World of Concrete), featured events, Top 10, guides, footer cities. The
  differences all come from the 117 imported Canadian events being Canada only: "241
  trade shows" (Production 358), lower segment and month counts, "Coming up next" without
  Landscape Ontario Congress and Calgary Renovation Show (so MCAA Annual Convention and
  Canadian Roofing Expo move in), no Canadian provinces in the state grid or footer
  states; plus the US | CA switcher.
- **`/ca`**: "123 trade shows", hero BUILDEX Vancouver, the 4 quick links, "Coming up
  next" from Landscape Ontario Congress, province grid (Ontario 45 … PEI 1), footer
  cities Toronto … Halifax. `/ca/events`, `/ca/provinces/ontario`, `/ca/calendar`, an
  imported event on `/ca` and its `.ics`: 200. The same imported event on the US site:
  404; BUILDEX Vancouver: 200 on both; `/states/ontario`: 404.
- **Admin save**, temporary admin through the REST API with the preview's Origin:
  created a Canada-only draft `test-admin-save` in the Canada locale (Timing note
  "test-ca spring"), saved it again ("test-ca summer"), read it back (Canada note stored,
  US note empty), deleted it. The same cookie from another Origin is not signed in.
- **Cleanup**: test event deleted; temporary admin deleted (users 2 → 1). The cleanup of
  orphaned admin preferences also removed **7 preferences that came with main's copy**
  (list column settings of users that no longer exist on main; `payload_preferences`
  28 → 21). Not visible anywhere, but a difference from main's counts.
- **Counts vs main** (the copy at the reset): every content and visitor table is the
  same (events 358, segments 18, regions 65, cities 105, guides 7, rsvps 4, visitors 2,
  users 1, …). Differences: `payload_migrations` 21 → 26, `_events_v` 415 → 538 (one
  version per event changed by the script) with its rels, Home settings lists (Canada
  row), the 7 preferences above, and the new locale and availability tables.

## Decisions (yours)

- Paths: only regions differ. US `/states/...`, Canada `/ca/provinces/...`. Everything
  else uses the same words under `/ca`.
- Webflow-style inheritance instead of pre-filling Canada: new items default to US and
  Canada; empty Canada values inherit the US; "Reset to US" per field; the Canada slug
  inherits the US slug; keep the "Canada text not shown" note.
- Leave the existing test versions and empty Canada rows. No direct DB edits.
- All segments on US and Canada; guides US-only.
- Visitors are shared across sites; unsubscribe stays global per email.
- Canada alert sign-ups: consent box unticked, stored with time, country and wording
  version (`ca-alerts-2026-12`). Wording: "Yes, email me updates about Canadian
  construction events. Unsubscribe any time."
- Canada profile "Send me updates about the events I pick": unticked by default, consent
  stored the same way (`ca-optin-2026-12`). US unchanged.
- Preview and local share the localization Neon branch on purpose.
- `EMAIL_TEST_RECIPIENTS` is set on Preview (branch `localization`). Skipped sends are
  written to the email log so they show in the admin.
- Emails go only to `EMAIL_TEST_RECIPIENTS` while testing.
- Webflow news sync: skip; if built later, add a US / Canada / both tag.
- "Duplicate as Canada event": US text into the Canada locale, Canada only, draft,
  `<slug>-canada`, no RSVPs, subscribers or gallery; opens the new draft.
- Picker warnings under each field; the sidebar link list is dropped.
- Canada hero: falls back to the first featured Canada event when the hero isn't on
  Canada (US rule unchanged). For the review, Canada picks its own hero (BUILDEX
  Vancouver) instead of featuring it, because "featured" is shared with the US.
- Canada home content and the US list cleanup are in `scripts/canada-content.mjs
--with-home`, to run after a merge only if the client approves.

## Decisions (implementation, made along the way)

- The signed OG card is used only when there's no uploaded SEO image.
- Sitemap and hreflang share one indexable list. Pages that are noindex, "not in
  sitemap" or have a custom canonical elsewhere get no hreflang and aren't listed.
- A Canada segment, region or city page with no Canada events stays a 404, out of the
  sitemap and without hreflang (same rule as the US).
- `inLanguage` only on Event and WebSite JSON-LD.
- Update-email change keys unchanged.
- Emails about an event removed from a site link to the other site.
- A preview without a test list sends nothing (logged as skipped).
- A later real send takes over a skipped email-log row.
- Restoring a profile from the browser keeps the stored opt-in (it can't undo an
  unsubscribe or count as Canada consent).
- The Canada copy also leaves out the featured flag and a custom canonical URL (it would
  point Google at the US page). It's refused for Canada-only events (no US version), and
  the button is disabled while the form has unsaved changes.
- The homepage banner (Home settings) is per country field by field, like the rest of
  Home settings; Canada starts empty and inherits the US banner and mode.
- Redirect cleanup on delete uses each locale's own slug (or the US slug it falls back
  to), so it never removes another item's redirect.

## Open items

- **Remove the DB host guard** (`node scripts/check-db-host.mjs &&` in `vercel-build`)
  before any merge into `main`, or Production builds will fail.
- **`RESEND_API_KEY` is missing on Preview.** Real Canada sign-ups on the preview log
  `skipped_no_key`. Add the key for Preview (branch `localization`) and redeploy.
  `EMAIL_TEST_RECIPIENTS` is present at runtime and contains the test address.
- **Test versions and empty Canada rows** stay as they are (your call, no direct DB edits).
- `mcaa-mason-convention` was published in the admin at 08:19 UTC on 2026-12-07, not by
  me (`_events_v` 82 → 83). Left alone.
- **Canada content step on Production** (see `docs/merge-plan.md`): the migration leaves
  provinces, Canadian cities and Canadian events US-only (the script's rules now: segments
  US + Canada, six original Canadian events on both, imported Canadian events Canada only). Run
  `scripts/canada-content.mjs -- --with-home` (dry run, then `--apply --host=...`) once
  after the merge, or leave it to editors (then fix the "set to Canada" line in
  `docs/localization.md`).
- Canada's "Coming up next" starts with MCAA Annual Convention (Las Vegas): the event
  published in the admin on 2026-12-07 is available in both countries. Client's call.
- **Postal address** is missing in Site settings; every email footer needs one (CASL).
- The event page sends the whole event, gallery included, to the "Planning to attend?"
  box, so a gallery hidden on Canada is still in the page data (not shown). Same on
  `main`. Small follow-up: pass only the fields the box uses.
- Event page `og:image` URLs include the internal `/us/` (or `/ca/`) prefix,
  e.g. `/us/events/<slug>/opengraph-image-…`, which 307-redirects to the image. It
  works (crawlers follow it), but it would be cleaner without the redirect. Same after the
  merge on Production. Small follow-up.
- Segment cards say "1 events" (`{count} events`, same on `main`). Small follow-up.
- Rollback after the merge needs a Neon restore, not a git revert (the migrations move
  content into locales).

## Still to do

Parked. When you pick it up again:

- Your and the client's review of the preview.
- Only after the client's OK: merge `main` in again, then the merge in
  `docs/merge-plan.md` (remove the build guard first; run `canada-content.mjs` after
  the deploy if wanted).
