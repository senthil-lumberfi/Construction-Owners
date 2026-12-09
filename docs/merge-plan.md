# Merging US / Canada into main: plan

Internal checklist for when the client approves the Canada site. Nothing here runs until
then. The client guide is `docs/localization.md`; the build history is
`docs/localization-progress.md`.

## What the merge does

- Code: `localization` brings next-intl routing (Canada under `/ca`), per-country content
  and sections, the US | CA switcher and geo bar, per-site emails, CASL consent, and SEO
  per site. One new dependency, `next-intl`. No new Production environment variables (it reads
  Vercel's own `VERCEL_ENV` and `VERCEL_BRANCH_URL`). The optional `PREVIEW_SITE_URL`
  (Preview only) sets a preview's own address and trusted origin; Production ignores it.
- Database: the Production build runs `payload migrate`, which applies five migrations
  (after main's 21, which end with `20261208_065354_homepage_banner_in_home_settings`,
  `20261209_081058_event_import_schema` and `20261209_090320_segment_show_on_homepage`).
  `payload migrate` runs the pending files in file-name order, so these five run after
  main's even though three are dated earlier. The localization database was reset from
  main on 2026-12-09 and ran them in exactly this order, as Production will:
  1. `20261206_152824_localization`: moves every existing text, slug and SEO value into
     the US locale, adds the Canada locale, "Available in" (set to US only on every
     existing item, the 13 provinces and territories included) and "Show on".
  2. `20261207_074142_phase3_lead_locales`: the site on RSVPs, subscriptions and guide
     downloads (existing rows become US).
  3. `20261207_082223_phase3_optin_consent_skipped_emails`: consent fields and the
     skipped email statuses.
  4. `20261208_075545_homepage_banner_localization`: the homepage banner in Home settings
     becomes per country. Its current values become the US values; Canada starts empty
     and inherits them. Needs main's `065354` first.
  5. `20261209_101500_import_schema_localization`: main's import schema per country:
     event type names and slugs, and the events' Timing note, move to locale tables
     (current values become the US values). Needs main's `081058` first. Hand-written
     (`migrate:create` needs a terminal for its rename questions); its snapshot was
     generated from the config and matches the database after the run, column for
     column.
     Main's `065354` has one change on this branch: it copies the Lumber banner from the
     US locale when banners are already localized (only on a fresh database, where
     migrations run by file name and 1 runs first). On main's schema it does exactly what
     main's does, and on Production it has already run.
- After it, the US site looks the same as before, apart from the US | CA switcher in the
  header (`docs/differences-from-design.md`, item 24). Canadian events, provinces and
  cities stay US-only (Ontario stays at `/states/ontario`) until the Canada content step
  below runs.
- **No simple rollback.** Migration 1 moves content into locale tables, so going back
  needs a database restore, not a git revert (see Rollback).

## Before the merge

1. **Client OK** in writing, and an agreed time with no editing in the admin (content
   saved during the deploy could be lost if a restore is needed).
2. **Remove the build guard.** In `package.json`, `vercel-build` must go back to:
   `cross-env NODE_OPTIONS=--no-deprecation payload migrate && npm run build`.
   Delete `scripts/check-db-host.mjs`. Otherwise every Production build stops with
   "Database guard". Do this as the last commit on the merge branch.
3. **Merge the latest `main` into `localization`** again, resolve conflicts, and rerun
   `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. If `main` has new
   migrations, add them to `src/migrations/index.ts` (file-name order) and check that
   this branch's migrations still run after them on a copy (see the 2026-12-09 reset in
   the progress notes).
4. **Production settings (Vercel, Production only):**
   - `EMAIL_TEST_RECIPIENTS` must **not** be set, or only test addresses get email.
   - `RESEND_API_KEY`, `EMAIL_FROM` and the site URL stay as they are.
5. **Site settings: postal address.** Every email footer needs one (CASL). Today the
   footer has no address and the server logs a warning. Ask the client for it.
6. **Back up the Production database.** In Neon, create a branch from the Production
   branch named `pre-localization-YYYY-MM-DD` (instant, no downtime). Note the time; it's
   also a point-in-time restore target.
7. **Record row counts** on Production (read-only; prints only the host, which must be
   the main database host `ep-rough-field-bc11u8x7`):
   `node --env-file=<production env file> scripts/db-counts.mjs counts-before.json`

## The merge

1. Open a PR from `localization` to `main` (merge commit, not squash, so the history and
   the migration commit stay readable).
2. Review the PR diff for the build guard (gone) and the migration index (main's
   migrations first).
3. Merge. Vercel builds Production; the build runs the four migrations, then `next build`.
   If the build fails before or during `payload migrate`, the live site keeps serving the
   previous deployment. Check the build log for the migration lines.

## Right after the deploy

1. Counts: run `scripts/db-counts.mjs` again into `counts-after.json` and compare with
   `node scripts/db-counts.mjs --compare counts-before.json counts-after.json`. Expected:
   the same rows in every content and visitor table; new `*_locales`,
   `*_available_in` tables filled (one row per item, `us`).
2. US site: Home, an event, a segment, a state, a city, a guide, the calendar and My
   events look as before (plus the switcher). Old addresses work; redirects still work.
3. Canada site: `/ca` loads. It has no content until editors tick Canada on items.
4. Admin: "How Canada works" on the dashboard; an event opens with the locale switcher;
   "Available in" shows United States on existing items.
5. Emails: RSVP on a test event with a team address; the confirmation arrives with US
   links. Check the email log in the admin.
6. `/sitemap.xml` and `/robots.txt` load; a US page has `hreflang` en-US / x-default.
7. Google Search Console: resubmit the sitemap.

## Canada content step (decision needed before the merge)

On the localization database a one-off content change made the Canadian items match the
Canada site. It's now `scripts/canada-content.mjs` (Local API, so hooks and versions run
as for an editor's save):

- the 13 provinces and territories: Available in **Canada only** (`/states/ontario` then
  answers 404 with a link to `/ca/provinces/ontario`, and they leave the US homepage's
  "by state" grid);
- cities: the same as their province or state;
- segments: **US and Canada**;
- events: the two sites are **fully separate** (decided 2026-12-09). Events in Canada
  (by province, or by city when no province is set) **Canada only**, the six original
  Canadian events included; every other event **US only**. A published event with
  unpublished changes is skipped and reported (the save would replace its draft).
  (On the localization data: 123 events in Canada, 235 in the US or with no place yet.)
- with `--with-home`, Home settings in the **Canada locale only**: hero event BUILDEX
  Vancouver, featured cities (as many as the US home has) and footer provinces that
  have published Canada events (most events first), and Canada quick links (All events in Canada, Ontario, British
  Columbia, Canadian Roofing Expo; each only if its page exists). US values are checked
  unchanged after the save.

The migration doesn't do this, so on Production the provinces stay US-only. If the
client approves, run it once after the deploy:

1. Dry run, which prints the database host and every planned change:
   `npx payload run scripts/canada-content.mjs -- --with-home`
2. Apply, with `--host` set to the start of the Production host (`ep-rough-field-bc11u8x7`):
   `npx payload run scripts/canada-content.mjs -- --with-home --apply --host=ep-rough-field-bc11u8x7`
   (the `--` is needed, or `payload run` drops the flags and only a dry run happens).
3. The script runs outside the site, so the pages don't refresh on their own: save Home
   settings once in the admin (no change needed), which refreshes every page.

Otherwise leave it to the editors; `docs/localization.md` says the provinces are "set to
Canada", so if the step doesn't run, change that line. `--with-home` also removes the
cities and states that are no longer on the US site (Vancouver, Mississauga, Ontario,
British Columbia on today's data) from the US featured cities and footer states; the US
site already leaves them out, so its output doesn't change.

## After go-live (content, by the client)

- Tick **Canada** on the events, segments, guides, cities, banners and pages to show
  there, and add Canada text where it should differ (see `docs/localization.md`).
- A province or city page appears once it has a published event available in Canada.
- Homepage: Canada quick links and the Top 10 guide (guides are US-only for now, so the
  Canada homepage hides the Top 10 until a guide is ticked for Canada).
- Privacy policy update for Canada (PIPEDA) and the consent wording (legal review).

## Rollback

Code-only revert is **not** enough: the old code can't read content that now lives in the
locale tables.

1. In Neon, restore the Production branch from `pre-localization-YYYY-MM-DD` (or a
   point-in-time restore to just before the deploy). Anything saved since is lost.
2. In Vercel, promote the last Production deployment from before the merge (Instant
   Rollback), then revert the merge commit on `main` so the next build matches.
3. Re-run the counts and compare with `counts-before.json`.

## Not part of the merge

- The localization Neon branch (`ep-damp-recipe-bcik0l85`) and its test history stay
  separate; nothing is copied from it to Production. Delete it after go-live.
- If the client says no: delete the `localization` branch, the worktree and the Neon
  branch. `main` and Production are untouched.
