# Localization (US / Canada): progress

Internal working notes for the `localization` branch. Not a client document (the
client-facing guide is `docs/localization.md`).

Spec: `design/prompt-localization-us-ca.md` (kept in the main project folder, untracked).
Re-read this file and the spec at the start of every phase.

Last updated: 2026-12-07, after Phases 5 and 6.

## Where things are

- Branch: `localization`, in the worktree `construction-events-localization`. The main
  folder, `main`, Production and the main database are never touched.
- Preview: https://construction-events-git-localization-nimesh23.vercel.app
- `main` tip at the last merge check: `41aa02d` (nothing new to merge at the start of
  Phases 3, 4 and 5).
- `main`'s two bug fixes (unsubscribe-undo, duplicate RSVP) weren't on `origin/main` or
  local `main` at the start of Phase 5. Merge them at the start of Phase 7.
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
- Two bugs that exist on `main` are fixed only here: Payload unique-index errors weren't
  recognised (double-click guards), and restoring a profile could undo an unsubscribe.
  They reach `main` with the merge.
- Rollback after the merge needs a Neon restore, not a git revert (the migrations move
  content into locales).

## Row counts after Phase 5 and 6 cleanup

events 43, guides 7, segments 10, visitors 2, rsvps 4, rsvp_cancellations 2,
event_subscriptions 0, guide_downloads 3, email_log 0, users 1, redirects 0,
`_events_v` 83. Every table matches the end of Phase 4.

## Still to do

### Phase 7: test, then push the branch

- First merge `main`, including its two bug fixes (unsubscribe-undo, duplicate RSVP)
  once they're on `origin/main`.
- Also check on the preview: the "How Canada works" note and "Duplicate as Canada
  event" in the real admin (opens the Canada draft).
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
