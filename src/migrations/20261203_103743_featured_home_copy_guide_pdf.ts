import { randomBytes } from 'node:crypto'

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

import {
  CITY_TIPS,
  FEATURED_EVENTS,
  FOOTER_STATE_CODES,
  HOME_META_DESCRIPTION,
  LUMBER_URL,
  RANKED_GUIDES,
} from '../data/copy'

/**
 * The planning guide wording as it was when this migration ran (the automatic guide
 * was later replaced by Events → Event guide, 20261214_*_event_guide).
 */
const PLANNING_GUIDE_COPY = {
  kicker: 'Construction Owners · 2027 event planning guide',
  beforeYouGo: [
    'Register early and check for owner or member pricing.',
    'Book your hotel inside the official room block.',
    'List the 5–10 people or exhibitors you want to meet and request time before the show.',
    'Block time after each day to write down follow-ups.',
  ],
  partnerNote:
    'Construction Owners is the official media partner. Find news, interviews and photos on the event page.',
}

/** Seed values this migration replaces with the design's wording (only where unchanged). */
const OLD_CITY_TIP = 'Book hotels early: room blocks near the big venues fill first.'
const OLD_DESCRIPTION =
  'Discover 2027 construction trade shows, conventions and association meetings across the US and Canada. Explore by segment, state and month.'
const OLD_LUMBER_URL =
  'https://www.lumberfi.com/?utm_source=constructionowners&utm_medium=events_hub&utm_campaign=events_2027'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "site_settings_planning_guide_before_you_go" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  ALTER TABLE "cities" ALTER COLUMN "tip" DROP DEFAULT;
  ALTER TABLE "events" ADD COLUMN "guide_pdf_id" integer;
  ALTER TABLE "events" ADD COLUMN "featured" boolean DEFAULT false;
  ALTER TABLE "events" ADD COLUMN "featured_order" numeric;
  ALTER TABLE "_events_v" ADD COLUMN "version_guide_pdf_id" integer;
  ALTER TABLE "_events_v" ADD COLUMN "version_featured" boolean DEFAULT false;
  ALTER TABLE "_events_v" ADD COLUMN "version_featured_order" numeric;
  ALTER TABLE "guides" ADD COLUMN "ranked" boolean DEFAULT false;
  ALTER TABLE "home_settings" ADD COLUMN "hero_copy_title" varchar DEFAULT 'Find the construction events worth the trip';
  ALTER TABLE "home_settings" ADD COLUMN "hero_copy_lede" varchar DEFAULT '{count} trade shows, conventions and association meetings across the US and Canada in 2027, picked for the people who run construction companies.';
  ALTER TABLE "home_settings" ADD COLUMN "hero_copy_search_placeholder" varchar DEFAULT 'Search events, cities or associations';
  ALTER TABLE "home_settings" ADD COLUMN "featured_copy_kicker" varchar DEFAULT 'Featured events';
  ALTER TABLE "home_settings" ADD COLUMN "featured_copy_title" varchar DEFAULT 'See what’s happening at these events';
  ALTER TABLE "home_settings" ADD COLUMN "featured_copy_partner_subtitle" varchar DEFAULT 'Our team is on the floor at these events with news, on-site interviews and photos.';
  ALTER TABLE "home_settings" ADD COLUMN "featured_copy_subtitle" varchar DEFAULT 'Hand-picked events worth the trip.';
  ALTER TABLE "home_settings" ADD COLUMN "section_copy_top10_title" varchar DEFAULT 'Top 10 must-attend events of 2027';
  ALTER TABLE "home_settings" ADD COLUMN "section_copy_top10_subtitle" varchar DEFAULT 'Where you’ll find the most construction owners and senior leaders.';
  ALTER TABLE "home_settings" ADD COLUMN "section_copy_segments_title" varchar DEFAULT 'Explore by segment';
  ALTER TABLE "home_settings" ADD COLUMN "section_copy_segments_subtitle" varchar DEFAULT 'Find the events built for your trade.';
  ALTER TABLE "home_settings" ADD COLUMN "section_copy_upcoming_title" varchar DEFAULT 'Coming up next';
  ALTER TABLE "home_settings" ADD COLUMN "section_copy_upcoming_subtitle" varchar DEFAULT 'The first events on the 2027 calendar.';
  ALTER TABLE "home_settings" ADD COLUMN "section_copy_states_title" varchar DEFAULT 'Explore by state and province';
  ALTER TABLE "home_settings" ADD COLUMN "section_copy_states_subtitle" varchar DEFAULT 'Plan around the places you can reach.';
  ALTER TABLE "home_settings" ADD COLUMN "section_copy_months_title" varchar DEFAULT 'Explore by month';
  ALTER TABLE "home_settings_rels" ADD COLUMN "regions_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "planning_guide_kicker" varchar DEFAULT 'Construction Owners · 2027 event planning guide';
  ALTER TABLE "site_settings" ADD COLUMN "planning_guide_partner_note" varchar DEFAULT 'Construction Owners is the official media partner. Find news, interviews and photos on the event page.';
  ALTER TABLE "site_settings_planning_guide_before_you_go" ADD CONSTRAINT "site_settings_planning_guide_before_you_go_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "site_settings_planning_guide_before_you_go_order_idx" ON "site_settings_planning_guide_before_you_go" USING btree ("_order");
  CREATE INDEX "site_settings_planning_guide_before_you_go_parent_id_idx" ON "site_settings_planning_guide_before_you_go" USING btree ("_parent_id");
  ALTER TABLE "events" ADD CONSTRAINT "events_guide_pdf_id_media_id_fk" FOREIGN KEY ("guide_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_guide_pdf_id_media_id_fk" FOREIGN KEY ("version_guide_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_settings_rels" ADD CONSTRAINT "home_settings_rels_regions_fk" FOREIGN KEY ("regions_id") REFERENCES "public"."regions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "events_guide_pdf_idx" ON "events" USING btree ("guide_pdf_id");
  CREATE INDEX "events_featured_idx" ON "events" USING btree ("featured");
  CREATE INDEX "_events_v_version_version_guide_pdf_idx" ON "_events_v" USING btree ("version_guide_pdf_id");
  CREATE INDEX "_events_v_version_version_featured_idx" ON "_events_v" USING btree ("version_featured");
  CREATE INDEX "home_settings_rels_regions_id_idx" ON "home_settings_rels" USING btree ("regions_id");`)

  /* ---- content to match design/reference-ui.html ---- */

  // Featured on the homepage: SRC Convention 2027 (published row and its latest version).
  for (const slug of FEATURED_EVENTS) {
    await db.execute(sql`UPDATE "events" SET "featured" = true WHERE "slug" = ${slug}`)
    await db.execute(sql`
      UPDATE "_events_v" SET "version_featured" = true
      WHERE "latest" = true AND "parent_id" IN (SELECT "id" FROM "events" WHERE "slug" = ${slug})`)
  }
  // Numbered guides: Top 10, data center, union.
  for (const slug of RANKED_GUIDES) {
    await db.execute(sql`UPDATE "guides" SET "ranked" = true WHERE "slug" = ${slug}`)
  }
  // City tips: only Las Vegas keeps one. Tips an editor wrote are left alone.
  await db.execute(sql`
    UPDATE "cities" SET "tip" = NULL
    WHERE "tip" = ${OLD_CITY_TIP} AND "name" NOT IN (${sql.join(
      Object.keys(CITY_TIPS).map((n) => sql`${n}`),
      sql`, `,
    )})`)
  for (const [name, tip] of Object.entries(CITY_TIPS)) {
    await db.execute(
      sql`UPDATE "cities" SET "tip" = ${tip} WHERE "name" = ${name} AND ("tip" IS NULL OR "tip" = '')`,
    )
  }
  await db.execute(sql`UPDATE "sponsors" SET "url" = ${LUMBER_URL} WHERE "url" = ${OLD_LUMBER_URL}`)

  // Raw SQL against the columns that exist at this point (not the Payload API, which would
  // read today's schema, e.g. regions_locales, and fail on an empty database). Same effect as
  // before on a database that has data; nothing to do on an empty one.

  // Footer states: only when Home settings exists and has none yet.
  const [home] = (await db.execute(sql`SELECT "id" FROM "home_settings" LIMIT 1`)).rows as {
    id: number
  }[]
  if (home) {
    const has = await db.execute(
      sql`SELECT 1 FROM "home_settings_rels" WHERE "parent_id" = ${home.id} AND "path" = 'footerStates' LIMIT 1`,
    )
    if (!has.rows.length) {
      const regions = (
        await db.execute(
          sql`SELECT "id", "code" FROM "regions" WHERE "code" IN (${sql.join(
            FOOTER_STATE_CODES.map((c) => sql`${c}`),
            sql`, `,
          )})`,
        )
      ).rows as { id: number; code: string }[]
      const footerStates = FOOTER_STATE_CODES.flatMap((code) => {
        const r = regions.find((d) => d.code === code)
        return r ? [r.id] : []
      })
      for (const [i, regionId] of footerStates.entries()) {
        await db.execute(sql`
          INSERT INTO "home_settings_rels" ("order", "parent_id", "path", "regions_id")
          VALUES (${i + 1}, ${home.id}, 'footerStates', ${regionId})`)
      }
    }
  }

  // Site settings: design wording for the description and the planning guide, only where unset.
  const [site] = (
    await db.execute(
      sql`SELECT "id", "site_name", "default_description", "planning_guide_kicker", "planning_guide_partner_note" FROM "site_settings" LIMIT 1`,
    )
  ).rows as {
    id: number
    site_name: string | null
    default_description: string | null
    planning_guide_kicker: string | null
    planning_guide_partner_note: string | null
  }[]
  if (site?.site_name) {
    await db.execute(sql`
      UPDATE "site_settings" SET
        "default_description" = ${site.default_description === OLD_DESCRIPTION ? HOME_META_DESCRIPTION : site.default_description},
        "planning_guide_kicker" = ${site.planning_guide_kicker || PLANNING_GUIDE_COPY.kicker},
        "planning_guide_partner_note" = ${site.planning_guide_partner_note || PLANNING_GUIDE_COPY.partnerNote},
        "updated_at" = now()
      WHERE "id" = ${site.id}`)
    const tips = await db.execute(
      sql`SELECT 1 FROM "site_settings_planning_guide_before_you_go" WHERE "_parent_id" = ${site.id} LIMIT 1`,
    )
    if (!tips.rows.length) {
      for (const [i, text] of PLANNING_GUIDE_COPY.beforeYouGo.entries()) {
        await db.execute(sql`
          INSERT INTO "site_settings_planning_guide_before_you_go" ("_order", "_parent_id", "id", "text")
          VALUES (${i + 1}, ${site.id}, ${randomBytes(12).toString('hex')}, ${text})`)
      }
    }
  }
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_planning_guide_before_you_go" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "site_settings_planning_guide_before_you_go" CASCADE;
  ALTER TABLE "events" DROP CONSTRAINT "events_guide_pdf_id_media_id_fk";
  
  ALTER TABLE "_events_v" DROP CONSTRAINT "_events_v_version_guide_pdf_id_media_id_fk";
  
  ALTER TABLE "home_settings_rels" DROP CONSTRAINT "home_settings_rels_regions_fk";
  
  DROP INDEX "events_guide_pdf_idx";
  DROP INDEX "events_featured_idx";
  DROP INDEX "_events_v_version_version_guide_pdf_idx";
  DROP INDEX "_events_v_version_version_featured_idx";
  DROP INDEX "home_settings_rels_regions_id_idx";
  ALTER TABLE "cities" ALTER COLUMN "tip" SET DEFAULT 'Book hotels early: room blocks near the big venues fill first.';
  ALTER TABLE "events" DROP COLUMN "guide_pdf_id";
  ALTER TABLE "events" DROP COLUMN "featured";
  ALTER TABLE "events" DROP COLUMN "featured_order";
  ALTER TABLE "_events_v" DROP COLUMN "version_guide_pdf_id";
  ALTER TABLE "_events_v" DROP COLUMN "version_featured";
  ALTER TABLE "_events_v" DROP COLUMN "version_featured_order";
  ALTER TABLE "guides" DROP COLUMN "ranked";
  ALTER TABLE "home_settings" DROP COLUMN "hero_copy_title";
  ALTER TABLE "home_settings" DROP COLUMN "hero_copy_lede";
  ALTER TABLE "home_settings" DROP COLUMN "hero_copy_search_placeholder";
  ALTER TABLE "home_settings" DROP COLUMN "featured_copy_kicker";
  ALTER TABLE "home_settings" DROP COLUMN "featured_copy_title";
  ALTER TABLE "home_settings" DROP COLUMN "featured_copy_partner_subtitle";
  ALTER TABLE "home_settings" DROP COLUMN "featured_copy_subtitle";
  ALTER TABLE "home_settings" DROP COLUMN "section_copy_top10_title";
  ALTER TABLE "home_settings" DROP COLUMN "section_copy_top10_subtitle";
  ALTER TABLE "home_settings" DROP COLUMN "section_copy_segments_title";
  ALTER TABLE "home_settings" DROP COLUMN "section_copy_segments_subtitle";
  ALTER TABLE "home_settings" DROP COLUMN "section_copy_upcoming_title";
  ALTER TABLE "home_settings" DROP COLUMN "section_copy_upcoming_subtitle";
  ALTER TABLE "home_settings" DROP COLUMN "section_copy_states_title";
  ALTER TABLE "home_settings" DROP COLUMN "section_copy_states_subtitle";
  ALTER TABLE "home_settings" DROP COLUMN "section_copy_months_title";
  ALTER TABLE "home_settings_rels" DROP COLUMN "regions_id";
  ALTER TABLE "site_settings" DROP COLUMN "planning_guide_kicker";
  ALTER TABLE "site_settings" DROP COLUMN "planning_guide_partner_note";`)
}
