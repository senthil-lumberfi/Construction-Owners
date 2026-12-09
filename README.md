# Construction Owners Events 2027

A directory of 2027 construction trade shows, conventions and association meetings
across the US and Canada, "picked for the people who run construction companies".

Visitors browse events by segment, state or province, city, month, curated guides and a
year calendar; mark events "I'm going" (with reminder and update emails); and download
guide PDFs. Editors manage everything in the admin.

- **Stack:** Next.js 16 (App Router) and Payload CMS 3 in one app, Neon Postgres,
  Vercel Blob (uploads), Resend (email), hosted on Vercel.
- **Two country sites, one admin:** the US site at `/`, the Canada site at `/ca`.
  Editors choose where each item appears and can give it Canada wording. See
  [docs/localization.md](docs/localization.md).
- **Admin:** `/admin` on any deployment (for example `https://<your domain>/admin`).
- **UI source of truth:** `design/reference-ui.html`. Intentional differences are listed in
  [docs/differences-from-design.md](docs/differences-from-design.md).
- **Original build spec:** `PROMPT.md`.

## Local setup

Requires Node `^22.23.5`, `^24.22.3` or `>=26.13.1`, and npm.

```bash
cp .env.example .env.local   # fill in at least DATABASE_URL and PAYLOAD_SECRET
npm install
npm run migrate              # creates the tables in the database DATABASE_URL points to
npm run seed                 # optional: sample content from design/reference-ui.html
npm run dev                  # http://localhost:3000, admin at http://localhost:3000/admin
```

Use your own development database (for example a Neon branch), never the production one:
`migrate`, `seed` and the scripts below write to whatever `DATABASE_URL` points to.

The first visit to `/admin` on an empty database asks you to create the first admin user
(or set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` before `npm run seed`).

## Environment variables

Names only; see `.env.example`. Set them in `.env.local` locally and in the Vercel
project settings for deployments.

| Variable                                  | What it's for                                                                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                            | Neon Postgres connection string (pooled). Required.                                                                                   |
| `DATABASE_URL_UNPOOLED`                   | Optional: the direct (unpooled) connection the Neon integration adds. The app uses `DATABASE_URL`; the scripts only print its host.   |
| `PAYLOAD_SECRET`                          | Long random string that signs admin sessions. Required.                                                                               |
| `NEXT_PUBLIC_SITE_URL`                    | The public address, e.g. `https://events.example.com`. Used in links, emails, sitemap and share images.                               |
| `PREVIEW_SITE_URL`                        | Optional, Vercel Preview only: the preview's own address.                                                                             |
| `BLOB_READ_WRITE_TOKEN`                   | Vercel Blob store for images and PDFs. Without it, uploads are stored locally (development only).                                     |
| `RESEND_API_KEY`                          | Resend API key. Without it, no email is sent.                                                                                         |
| `EMAIL_FROM`                              | Sender address on a domain verified in Resend.                                                                                        |
| `EMAIL_TEST_RECIPIENTS`                   | Optional, comma-separated: only these addresses receive email (testing). Preview and development deployments send nothing without it. |
| `RESEND_WEBHOOK_SECRET`                   | Signing secret of the Resend webhook (`/api/webhooks/resend`: bounces and complaints).                                                |
| `CRON_SECRET`                             | Protects the daily reminder job (`/api/cron/reminders`, scheduled in `vercel.json`).                                                  |
| `UNSUBSCRIBE_SECRET`                      | Signs the unsubscribe links in emails.                                                                                                |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Optional: the admin user `npm run seed` creates.                                                                                      |

## Deploy and database migrations

The app deploys on Vercel from the `main` branch; other branches get Preview deployments.

- Vercel runs `npm run vercel-build`, which is `payload migrate` and then `next build`:
  **every deployment first applies any new migrations to the database of that
  environment.** Give Preview deployments their own database (Neon branch), not Production's.
- Schema changes: change the collections in `src/collections`, then run
  `npm run migrate:create <name>` against a development database, review the generated file
  in `src/migrations` (keep existing data: Payload's generated SQL can drop columns), and
  commit it. Run `npm run generate:types` to refresh `src/payload-types.ts`.
- Take a database backup (a Neon branch) before deploying a migration or running a
  data script against Production.

## Scripts

| Command                                                     | What it does                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev` / `npm run build` / `npm start`               | Develop, build, run the built app.                                                                                                                                                                                                                            |
| `npm run lint` / `npm run typecheck` / `npm test`           | ESLint, TypeScript, unit tests (`node --test`).                                                                                                                                                                                                               |
| `npm run migrate` / `npm run migrate:create <name>`         | Apply / create database migrations.                                                                                                                                                                                                                           |
| `npm run generate:types` / `npm run generate:importmap`     | Regenerate Payload types / the admin import map.                                                                                                                                                                                                              |
| `npm run seed` (`seed:overwrite`)                           | Sample content (re-runnable; `overwrite` replaces seeded records).                                                                                                                                                                                            |
| `npm run import:events`                                     | **Dry run** of the event import from the spreadsheets in `data/import/` (sheet "Master events", header on row 5). Writes `data/import/review.xlsx` and changes nothing.                                                                                       |
| `npm run import:events:apply`                               | The same import, saved. Rules are at the top of `scripts/import-events.mjs`; name mappings (segments, event types, known duplicates, cities, extra states) in `scripts/import-mappings.mjs`. Matched events only get fields they have empty. Sends no emails. |
| `npx payload run scripts/canada-content.mjs -- --with-home` | **Dry run** of the one-off Canada setup (which items show on which site, Canada home settings). Add `--apply --host=<start of the database host it prints>` to save. Don't re-run `--with-home --apply` once the Canada home has been edited by hand.         |
| `node --env-file=.env.local scripts/db-counts.mjs <file>`   | Read-only row counts of every table, for before/after checks around a migration.                                                                                                                                                                              |

The import and Canada scripts save outside the website, so pages refresh on their own
schedule (within the hour) or straight away when any event is saved in the admin.

`data/import/` (client spreadsheets and review files) is not in git.

## Project layout

- `src/app/(frontend)/[locale]` — the public site (US and Canada).
- `src/app/(payload)` — the admin and Payload's API.
- `src/collections`, `src/globals` — the content model; `src/admin-help.ts` — admin field help.
- `src/lib` — data loading, dates, filters, email, calendar files, sitemap helpers.
- `src/migrations` — database migrations (applied on every Vercel deploy).
- `messages/` — US and Canada interface text.
- `docs/` — editor and design notes; `docs/archive/` — development history.
