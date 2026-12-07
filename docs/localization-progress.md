# Localization (US / Canada): progress

Internal working notes for the `localization` branch. Not a client document (the
client-facing guide will be `docs/localization.md`, Phase 6).

Spec: `design/prompt-localization-us-ca.md` (kept in the main project folder, untracked).
Re-read this file and the spec at the start of every phase.

Last updated: 2026-12-07, after Phase 4.

## Where things are

- Branch: `localization`, in the worktree `construction-events-localization`. The main
  folder, `main`, Production and the main database are never touched.
- Preview: https://construction-events-git-localization-nimesh23.vercel.app
- `main` tip at the last merge check: `41aa02d` (nothing new to merge at the start of
  Phases 3 and 4).
- Nothing is merged into `main`, no PR is open and nothing is deployed to Production.
  All of that waits for an explicit OK.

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

## Open items

- **Remove the DB host guard** (`node scripts/check-db-host.mjs &&` in `vercel-build`)
  before any merge into `main`, or Production builds will fail.
- **`RESEND_API_KEY` is missing on Preview.** Real Canada sign-ups on the preview log
  `skipped_no_key`. Add the key for Preview (branch `localization`) and redeploy.
  `EMAIL_TEST_RECIPIENTS` is present at runtime and contains the test address.
- **Test versions and empty Canada rows** stay as they are (your call, no direct DB edits).
- `mcaa-mason-convention` was published in the admin at 08:19 UTC on 2026-12-07, not by
  me (`_events_v` 82 → 83). Left alone.
- Two bugs that exist on `main` are fixed only here: Payload unique-index errors weren't
  recognised (double-click guards), and restoring a profile could undo an unsubscribe.
  They reach `main` with the merge.
- Rollback after the merge needs a Neon restore, not a git revert (the migrations move
  content into locales).

## Row counts after Phase 4 cleanup

events 43, guides 7, segments 10, visitors 2, rsvps 4, rsvp_cancellations 2,
event_subscriptions 0, guide_downloads 3, email_log 0, users 1, redirects 0,
`_events_v` 83.

## Still to do

### Phase 5: other integrations

- **Webflow news sync:** not built. No news collection or sync exists, so there's
  nothing to tag; report that and ask whether to add the country tag field later.
- **Cron reminders:** already use the RSVP locale for text and links (Phase 3). Re-check
  only.
- **Revalidation:** content changes call `revalidatePath('/', 'layout')`, which covers
  both sites and old slugs, plus the banner rotation per locale. Confirm both locale
  paths and old-slug 301s update without a redeploy.
- **Admin:** keep the admin in English. Add a short "How Canada works" note to the
  dashboard and to an admin guide in `docs/` (none exists yet).

### Phase 6: documentation

- `docs/localization.md`, client-facing, plain English, no internal notes: making an item
  US-only, Canada-only or both; editing Canada text and slugs with the locale switcher;
  inheritance and Reset to US; Show on for sections.
- Limitations: shared facts (dates, venue, images, links, status; a different Canada
  date or venue means a separate Canada-only event); both locales publish together; one
  locale at a time in the editor; duplicate-content risk; geo detection is only a
  suggestion bar; currency and units typed by hand; shared visitors and global
  unsubscribe; rollback needs a Neon restore; legal notes (CASL, PIPEDA and a privacy
  policy update, Quebec French rules; not legal advice).
- Add a summary item to `docs/differences-from-design.md` for the switcher, the geo bar
  and the breadcrumbs.

### Phase 7: test, then push the branch

- On the localization database only, create `test-*` fixtures and run the spec's 15
  checks (US-only and Canada-only events with cross-links, different Canada title and
  slug, fallback text, `/ca/provinces/ontario` with a Canada city, per-site home
  sections, gallery hidden on Canada, banners, Canada RSVP email and My events, CASL
  consent, per-locale slug 301, breadcrumbs, sitemap and hreflang samples, geo bar with
  a mocked header, cross-link warning, US pages pixel-identical).
- 1280px and 390px checks; lint, typecheck, unit tests and build.
- Delete all test data and report counts before and after.
- Push `localization`, send the preview URL, a summary, the path segments and open
  questions. No merge into `main`.
