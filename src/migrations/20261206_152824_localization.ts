/**
 * US / Canada localization (Phase 1).
 *
 * Moves every localized field into `<table>_locales` tables. The generated SQL only
 * created the new tables and dropped the old columns, so this file was hand-edited to
 * copy the existing values into the `us` locale in between, and to mark every item
 * (and every event version) as available in the US only. The live site reads the same
 * text afterwards; Canada has no rows yet and falls back to the US text.
 *
 * `down` reverses it: it re-adds the old columns, copies the US text back, and only
 * then drops the locale tables. Canada text is discarded on the way down.
 *
 * Payload runs each migration in one transaction, so a failed step changes nothing.
 */
import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

type DB = MigrateUpArgs['db']

/** [table that held the text, its new locales table]. */
const LOCALIZED: [source: string, locales: string][] = [
  ['events_news', 'events_news_locales'],
  ['events_videos', 'events_videos_locales'],
  ['events_gallery', 'events_gallery_locales'],
  ['events', 'events_locales'],
  ['_events_v_version_news', '_events_v_version_news_locales'],
  ['_events_v_version_videos', '_events_v_version_videos_locales'],
  ['_events_v_version_gallery', '_events_v_version_gallery_locales'],
  ['_events_v', '_events_v_locales'],
  ['guides_pinned', 'guides_pinned_locales'],
  ['guides', 'guides_locales'],
  ['segments', 'segments_locales'],
  ['regions', 'regions_locales'],
  ['cities', 'cities_locales'],
  ['media', 'media_locales'],
  ['banners', 'banners_locales'],
  ['sponsors', 'sponsors_locales'],
  ['pages', 'pages_locales'],
  ['home_settings', 'home_settings_locales'],
  ['site_settings', 'site_settings_locales'],
]

/** ["Available in" table, the table it belongs to]. */
const AVAILABLE_IN: [table: string, parent: string][] = [
  ['events_available_in', 'events'],
  ['_events_v_version_available_in', '_events_v'],
  ['guides_available_in', 'guides'],
  ['segments_available_in', 'segments'],
  ['regions_available_in', 'regions'],
  ['cities_available_in', 'cities'],
  ['banners_available_in', 'banners'],
  ['pages_available_in', 'pages'],
]

/** Localized arrays and relationships: their existing rows are the US ones. */
const LOCALE_ARRAYS = ['home_settings_quick_links', 'site_settings_planning_guide_before_you_go']
const LOCALE_RELS: [table: string, paths: string[]][] = [
  ['home_settings_rels', ['featuredCities', 'footerStates']],
]

const q = (name: string) => `"${name.replace(/"/g, '""')}"`

async function rows<T>(db: DB, query: string): Promise<T[]> {
  const res = (await db.execute(sql.raw(query))) as unknown as { rows: T[] }
  return res.rows
}

async function count(db: DB, query: string): Promise<number> {
  return Number((await rows<{ n: string | number }>(db, query))[0]?.n ?? 0)
}

/** The value columns of a locales table (everything except its id, locale and parent). */
async function localeColumns(db: DB, table: string): Promise<string[]> {
  const cols = await rows<{ column_name: string }>(
    db,
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = current_schema() AND table_name = '${table}'
       AND column_name NOT IN ('id', '_locale', '_parent_id')
     ORDER BY ordinal_position`,
  )
  if (!cols.length) throw new Error(`No columns found for ${table}`)
  return cols.map((c) => c.column_name)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(UP_SCHEMA))

  // Existing text becomes the US text: one locales row per existing row.
  for (const [source, locales] of LOCALIZED) {
    const cols = (await localeColumns(db, locales)).map(q).join(', ')
    await db.execute(
      sql.raw(
        `INSERT INTO ${q(locales)} (${cols}, "_locale", "_parent_id")
         SELECT ${cols}, 'us', "id" FROM ${q(source)}`,
      ),
    )
    const from = await count(db, `SELECT count(*) AS n FROM ${q(source)}`)
    const to = await count(db, `SELECT count(*) AS n FROM ${q(locales)} WHERE "_locale" = 'us'`)
    if (from !== to) throw new Error(`${locales}: copied ${to} of ${from} rows`)
  }

  // Localized relationships (homepage featured cities, footer states) are the US picks.
  for (const [table, paths] of LOCALE_RELS) {
    const list = paths.map((p) => `'${p}'`).join(', ')
    await db.execute(sql.raw(`UPDATE ${q(table)} SET "locale" = 'us' WHERE "path" IN (${list})`))
  }

  // Everything is available in the US only, as before.
  for (const [table, parent] of AVAILABLE_IN) {
    await db.execute(
      sql.raw(
        `INSERT INTO ${q(table)} ("order", "parent_id", "value") SELECT 1, "id", 'us' FROM ${q(parent)}`,
      ),
    )
  }

  await db.execute(sql.raw(UP_DROP_OLD_COLUMNS))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(DOWN_ADD_OLD_COLUMNS))

  // Copy the US text back.
  for (const [source, locales] of LOCALIZED) {
    const cols = await localeColumns(db, locales)
    const set = cols.map((c) => `${q(c)} = l.${q(c)}`).join(', ')
    await db.execute(
      sql.raw(
        `UPDATE ${q(source)} AS s SET ${set} FROM ${q(locales)} AS l
         WHERE l."_parent_id" = s."id" AND l."_locale" = 'us'`,
      ),
    )
  }
  await db.execute(sql.raw(DOWN_SET_NOT_NULL))

  // Drop Canada rows of localized arrays and relationships, and per-locale publish snapshots.
  for (const table of LOCALE_ARRAYS)
    await db.execute(sql.raw(`DELETE FROM ${q(table)} WHERE "_locale" <> 'us'`))
  for (const [table] of LOCALE_RELS)
    await db.execute(
      sql.raw(`DELETE FROM ${q(table)} WHERE "locale" IS NOT NULL AND "locale" <> 'us'`),
    )
  await db.execute(sql.raw(`DELETE FROM "_events_v" WHERE "snapshot" = true`))

  await db.execute(sql.raw(DOWN_REST))
}

// Generated by `payload migrate:create`, split so the data can be copied in between.

/** New types, locale tables and columns. The two new `_locale` columns on existing array rows start as 'us'. */
const UP_SCHEMA = `
  CREATE TYPE "public"."_locales" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum_events_available_in" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum__events_v_version_available_in" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum__events_v_published_locale" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum_guides_available_in" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum_segments_available_in" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum_regions_available_in" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum_cities_available_in" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum_banners_available_in" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum_pages_available_in" AS ENUM('us', 'ca');
  CREATE TABLE "events_news_locales" (
  	"tag" varchar,
  	"title" varchar,
  	"excerpt" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  CREATE TABLE "events_videos_locales" (
  	"title" varchar,
  	"who" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  CREATE TABLE "events_gallery_locales" (
  	"caption" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  CREATE TABLE "events_available_in" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_events_available_in",
  	"id" serial PRIMARY KEY NOT NULL
  );
  CREATE TABLE "events_locales" (
  	"name" varchar,
  	"trade_focus" varchar,
  	"audience" varchar,
  	"organizer" varchar,
  	"expected_attendance" varchar,
  	"about" varchar,
  	"hub_blurb" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_canonical_u_r_l" varchar,
  	"meta_noindex" boolean DEFAULT false,
  	"meta_include_in_sitemap" boolean DEFAULT true,
  	"slug" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "_events_v_version_news_locales" (
  	"tag" varchar,
  	"title" varchar,
  	"excerpt" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "_events_v_version_videos_locales" (
  	"title" varchar,
  	"who" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "_events_v_version_gallery_locales" (
  	"caption" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "_events_v_version_available_in" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__events_v_version_available_in",
  	"id" serial PRIMARY KEY NOT NULL
  );
  CREATE TABLE "_events_v_locales" (
  	"version_name" varchar,
  	"version_trade_focus" varchar,
  	"version_audience" varchar,
  	"version_organizer" varchar,
  	"version_expected_attendance" varchar,
  	"version_about" varchar,
  	"version_hub_blurb" varchar,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"version_meta_canonical_u_r_l" varchar,
  	"version_meta_noindex" boolean DEFAULT false,
  	"version_meta_include_in_sitemap" boolean DEFAULT true,
  	"version_slug" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "guides_pinned_locales" (
  	"why" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  CREATE TABLE "guides_available_in" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_guides_available_in",
  	"id" serial PRIMARY KEY NOT NULL
  );
  CREATE TABLE "guides_locales" (
  	"title" varchar,
  	"link_label" varchar,
  	"tag" varchar,
  	"intro" varchar,
  	"slug" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_canonical_u_r_l" varchar,
  	"meta_noindex" boolean DEFAULT false,
  	"meta_include_in_sitemap" boolean DEFAULT true,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "segments_available_in" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_segments_available_in",
  	"id" serial PRIMARY KEY NOT NULL
  );
  CREATE TABLE "segments_locales" (
  	"label" varchar,
  	"slug" varchar,
  	"description" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_canonical_u_r_l" varchar,
  	"meta_noindex" boolean DEFAULT false,
  	"meta_include_in_sitemap" boolean DEFAULT true,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "regions_available_in" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_regions_available_in",
  	"id" serial PRIMARY KEY NOT NULL
  );
  CREATE TABLE "regions_locales" (
  	"name" varchar,
  	"slug" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_canonical_u_r_l" varchar,
  	"meta_noindex" boolean DEFAULT false,
  	"meta_include_in_sitemap" boolean DEFAULT true,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "cities_available_in" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_cities_available_in",
  	"id" serial PRIMARY KEY NOT NULL
  );
  CREATE TABLE "cities_locales" (
  	"name" varchar,
  	"slug" varchar,
  	"tip" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_canonical_u_r_l" varchar,
  	"meta_noindex" boolean DEFAULT false,
  	"meta_include_in_sitemap" boolean DEFAULT true,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "media_locales" (
  	"alt" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "banners_available_in" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_banners_available_in",
  	"id" serial PRIMARY KEY NOT NULL
  );
  CREATE TABLE "banners_locales" (
  	"alt" varchar,
  	"wordmark" varchar,
  	"headline" varchar,
  	"body" varchar,
  	"button_label" varchar,
  	"link_url" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "sponsors_locales" (
  	"name" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "pages_available_in" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_pages_available_in",
  	"id" serial PRIMARY KEY NOT NULL
  );
  CREATE TABLE "pages_locales" (
  	"title" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_canonical_u_r_l" varchar,
  	"meta_noindex" boolean DEFAULT false,
  	"meta_include_in_sitemap" boolean DEFAULT true,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "home_settings_locales" (
  	"hero_event_id" integer,
  	"hero_badge" varchar DEFAULT 'Most anticipated',
  	"hero_copy_title" varchar DEFAULT 'Find the construction events worth the trip',
  	"hero_copy_lede" varchar DEFAULT '{count} trade shows, conventions and association meetings across the US and Canada in 2027, picked for the people who run construction companies.',
  	"hero_copy_search_placeholder" varchar DEFAULT 'Search events, cities or associations',
  	"featured_copy_kicker" varchar DEFAULT 'Featured events',
  	"featured_copy_title" varchar DEFAULT 'See what’s happening at these events',
  	"featured_copy_partner_subtitle" varchar DEFAULT 'Our team is on the floor at these events with news, on-site interviews and photos.',
  	"featured_copy_subtitle" varchar DEFAULT 'Hand-picked events worth the trip.',
  	"section_copy_top10_title" varchar DEFAULT 'Top 10 must-attend events of 2027',
  	"section_copy_top10_subtitle" varchar DEFAULT 'Where you’ll find the most construction owners and senior leaders.',
  	"section_copy_segments_title" varchar DEFAULT 'Explore by segment',
  	"section_copy_segments_subtitle" varchar DEFAULT 'Find the events built for your trade.',
  	"section_copy_upcoming_title" varchar DEFAULT 'Coming up next',
  	"section_copy_upcoming_subtitle" varchar DEFAULT 'The first events on the 2027 calendar.',
  	"section_copy_states_title" varchar DEFAULT 'Explore by state and province',
  	"section_copy_states_subtitle" varchar DEFAULT 'Plan around the places you can reach.',
  	"section_copy_months_title" varchar DEFAULT 'Explore by month',
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  CREATE TABLE "site_settings_locales" (
  	"site_name" varchar,
  	"title_template" varchar,
  	"default_title" varchar,
  	"default_description" varchar,
  	"organization_name" varchar,
  	"footer_heading" varchar,
  	"footer_subheading" varchar,
  	"footer_disclaimer" varchar,
  	"postal_address" varchar,
  	"planning_guide_kicker" varchar DEFAULT 'Construction Owners · 2027 event planning guide',
  	"planning_guide_partner_note" varchar DEFAULT 'Construction Owners is the official media partner. Find news, interviews and photos on the event page.',
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"meta_canonical_u_r_l" varchar,
  	"meta_noindex" boolean DEFAULT false,
  	"meta_include_in_sitemap" boolean DEFAULT true,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  ALTER TABLE "events" DROP CONSTRAINT "events_meta_image_id_media_id_fk";
  ALTER TABLE "_events_v" DROP CONSTRAINT "_events_v_version_meta_image_id_media_id_fk";
  ALTER TABLE "guides" DROP CONSTRAINT "guides_meta_image_id_media_id_fk";
  ALTER TABLE "segments" DROP CONSTRAINT "segments_meta_image_id_media_id_fk";
  ALTER TABLE "regions" DROP CONSTRAINT "regions_meta_image_id_media_id_fk";
  ALTER TABLE "cities" DROP CONSTRAINT "cities_meta_image_id_media_id_fk";
  ALTER TABLE "pages" DROP CONSTRAINT "pages_meta_image_id_media_id_fk";
  ALTER TABLE "home_settings" DROP CONSTRAINT "home_settings_hero_event_id_events_id_fk";
  ALTER TABLE "site_settings" DROP CONSTRAINT "site_settings_meta_image_id_media_id_fk";
  DROP INDEX "events_meta_meta_image_idx";
  DROP INDEX "events_slug_idx";
  DROP INDEX "_events_v_version_meta_version_meta_image_idx";
  DROP INDEX "_events_v_version_version_slug_idx";
  DROP INDEX "guides_slug_idx";
  DROP INDEX "guides_meta_meta_image_idx";
  DROP INDEX "segments_slug_idx";
  DROP INDEX "segments_meta_meta_image_idx";
  DROP INDEX "regions_slug_idx";
  DROP INDEX "regions_meta_meta_image_idx";
  DROP INDEX "cities_slug_idx";
  DROP INDEX "cities_meta_meta_image_idx";
  DROP INDEX "pages_meta_meta_image_idx";
  DROP INDEX "home_settings_hero_event_idx";
  DROP INDEX "site_settings_meta_meta_image_idx";
  DROP INDEX "home_settings_rels_cities_id_idx";
  DROP INDEX "home_settings_rels_regions_id_idx";
  ALTER TABLE "events" ADD COLUMN "show_on_hub_tiles_us" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "show_on_hub_tiles_ca" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "show_on_news_us" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "show_on_news_ca" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "show_on_videos_us" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "show_on_videos_ca" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "show_on_gallery_us" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "show_on_gallery_ca" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "show_on_banner_us" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "show_on_banner_ca" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "show_on_related_us" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "show_on_related_ca" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_show_on_hub_tiles_us" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_show_on_hub_tiles_ca" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_show_on_news_us" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_show_on_news_ca" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_show_on_videos_us" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_show_on_videos_ca" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_show_on_gallery_us" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_show_on_gallery_ca" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_show_on_banner_us" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_show_on_banner_ca" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_show_on_related_us" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_show_on_related_ca" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "snapshot" boolean;
  ALTER TABLE "_events_v" ADD COLUMN "published_locale" "enum__events_v_published_locale";
  ALTER TABLE "home_settings_quick_links" ADD COLUMN "_locale" "_locales" NOT NULL DEFAULT 'us';
  ALTER TABLE "home_settings_quick_links" ALTER COLUMN "_locale" DROP DEFAULT;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_featured_us" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_featured_ca" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_top10_us" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_top10_ca" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_segments_us" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_segments_ca" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_upcoming_us" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_upcoming_ca" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_banner_us" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_banner_ca" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_states_us" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_states_ca" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_months_us" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "show_on_months_ca" boolean DEFAULT true;
  ALTER TABLE "home_settings_rels" ADD COLUMN "locale" "_locales";
  ALTER TABLE "site_settings_planning_guide_before_you_go" ADD COLUMN "_locale" "_locales" NOT NULL DEFAULT 'us';
  ALTER TABLE "site_settings_planning_guide_before_you_go" ALTER COLUMN "_locale" DROP DEFAULT;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_segment_intro_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_segment_intro_ca" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_state_intro_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_state_intro_ca" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_city_intro_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_city_intro_ca" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_month_intro_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_month_intro_ca" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_guide_intro_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_guide_intro_ca" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_guides_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_guides_ca" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_segments_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_segments_ca" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_states_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_states_ca" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_cities_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_cities_ca" boolean DEFAULT true;
  ALTER TABLE "events_news_locales" ADD CONSTRAINT "events_news_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events_news"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_videos_locales" ADD CONSTRAINT "events_videos_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events_videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_gallery_locales" ADD CONSTRAINT "events_gallery_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events_gallery"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_available_in" ADD CONSTRAINT "events_available_in_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_locales" ADD CONSTRAINT "events_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events_locales" ADD CONSTRAINT "events_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v_version_news_locales" ADD CONSTRAINT "_events_v_version_news_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_events_v_version_news"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v_version_videos_locales" ADD CONSTRAINT "_events_v_version_videos_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_events_v_version_videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v_version_gallery_locales" ADD CONSTRAINT "_events_v_version_gallery_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_events_v_version_gallery"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v_version_available_in" ADD CONSTRAINT "_events_v_version_available_in_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_events_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v_locales" ADD CONSTRAINT "_events_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v_locales" ADD CONSTRAINT "_events_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_events_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_pinned_locales" ADD CONSTRAINT "guides_pinned_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides_pinned"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_available_in" ADD CONSTRAINT "guides_available_in_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "guides_locales" ADD CONSTRAINT "guides_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "guides_locales" ADD CONSTRAINT "guides_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "segments_available_in" ADD CONSTRAINT "segments_available_in_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."segments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "segments_locales" ADD CONSTRAINT "segments_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "segments_locales" ADD CONSTRAINT "segments_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."segments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "regions_available_in" ADD CONSTRAINT "regions_available_in_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."regions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "regions_locales" ADD CONSTRAINT "regions_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "regions_locales" ADD CONSTRAINT "regions_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."regions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cities_available_in" ADD CONSTRAINT "cities_available_in_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cities_locales" ADD CONSTRAINT "cities_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cities_locales" ADD CONSTRAINT "cities_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_locales" ADD CONSTRAINT "media_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_available_in" ADD CONSTRAINT "banners_available_in_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_locales" ADD CONSTRAINT "banners_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sponsors_locales" ADD CONSTRAINT "sponsors_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sponsors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_available_in" ADD CONSTRAINT "pages_available_in_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_locales" ADD CONSTRAINT "pages_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_locales" ADD CONSTRAINT "pages_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_settings_locales" ADD CONSTRAINT "home_settings_locales_hero_event_id_events_id_fk" FOREIGN KEY ("hero_event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_settings_locales" ADD CONSTRAINT "home_settings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_locales" ADD CONSTRAINT "site_settings_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings_locales" ADD CONSTRAINT "site_settings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "events_news_locales_locale_parent_id_unique" ON "events_news_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_news_locales_parent_id_idx" ON "events_news_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "events_videos_locales_locale_parent_id_unique" ON "events_videos_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_videos_locales_parent_id_idx" ON "events_videos_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "events_gallery_locales_locale_parent_id_unique" ON "events_gallery_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_gallery_locales_parent_id_idx" ON "events_gallery_locales" USING btree ("_parent_id");
  CREATE INDEX "events_available_in_order_idx" ON "events_available_in" USING btree ("order");
  CREATE INDEX "events_available_in_parent_idx" ON "events_available_in" USING btree ("parent_id");
  CREATE INDEX "events_meta_meta_image_idx" ON "events_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "events_slug_idx" ON "events_locales" USING btree ("slug","_locale");
  CREATE UNIQUE INDEX "events_locales_locale_parent_id_unique" ON "events_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_locales_parent_id_idx" ON "events_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_events_v_version_news_locales_locale_parent_id_unique" ON "_events_v_version_news_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_events_v_version_news_locales_parent_id_idx" ON "_events_v_version_news_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_events_v_version_videos_locales_locale_parent_id_unique" ON "_events_v_version_videos_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_events_v_version_videos_locales_parent_id_idx" ON "_events_v_version_videos_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_events_v_version_gallery_locales_locale_parent_id_unique" ON "_events_v_version_gallery_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_events_v_version_gallery_locales_parent_id_idx" ON "_events_v_version_gallery_locales" USING btree ("_parent_id");
  CREATE INDEX "_events_v_version_available_in_order_idx" ON "_events_v_version_available_in" USING btree ("order");
  CREATE INDEX "_events_v_version_available_in_parent_idx" ON "_events_v_version_available_in" USING btree ("parent_id");
  CREATE INDEX "_events_v_version_meta_version_meta_image_idx" ON "_events_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE INDEX "_events_v_version_version_slug_idx" ON "_events_v_locales" USING btree ("version_slug","_locale");
  CREATE UNIQUE INDEX "_events_v_locales_locale_parent_id_unique" ON "_events_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_events_v_locales_parent_id_idx" ON "_events_v_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "guides_pinned_locales_locale_parent_id_unique" ON "guides_pinned_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "guides_pinned_locales_parent_id_idx" ON "guides_pinned_locales" USING btree ("_parent_id");
  CREATE INDEX "guides_available_in_order_idx" ON "guides_available_in" USING btree ("order");
  CREATE INDEX "guides_available_in_parent_idx" ON "guides_available_in" USING btree ("parent_id");
  CREATE UNIQUE INDEX "guides_slug_idx" ON "guides_locales" USING btree ("slug","_locale");
  CREATE INDEX "guides_meta_meta_image_idx" ON "guides_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "guides_locales_locale_parent_id_unique" ON "guides_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "guides_locales_parent_id_idx" ON "guides_locales" USING btree ("_parent_id");
  CREATE INDEX "segments_available_in_order_idx" ON "segments_available_in" USING btree ("order");
  CREATE INDEX "segments_available_in_parent_idx" ON "segments_available_in" USING btree ("parent_id");
  CREATE UNIQUE INDEX "segments_slug_idx" ON "segments_locales" USING btree ("slug","_locale");
  CREATE INDEX "segments_meta_meta_image_idx" ON "segments_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "segments_locales_locale_parent_id_unique" ON "segments_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "segments_locales_parent_id_idx" ON "segments_locales" USING btree ("_parent_id");
  CREATE INDEX "regions_available_in_order_idx" ON "regions_available_in" USING btree ("order");
  CREATE INDEX "regions_available_in_parent_idx" ON "regions_available_in" USING btree ("parent_id");
  CREATE UNIQUE INDEX "regions_slug_idx" ON "regions_locales" USING btree ("slug","_locale");
  CREATE INDEX "regions_meta_meta_image_idx" ON "regions_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "regions_locales_locale_parent_id_unique" ON "regions_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "regions_locales_parent_id_idx" ON "regions_locales" USING btree ("_parent_id");
  CREATE INDEX "cities_available_in_order_idx" ON "cities_available_in" USING btree ("order");
  CREATE INDEX "cities_available_in_parent_idx" ON "cities_available_in" USING btree ("parent_id");
  CREATE UNIQUE INDEX "cities_slug_idx" ON "cities_locales" USING btree ("slug","_locale");
  CREATE INDEX "cities_meta_meta_image_idx" ON "cities_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "cities_locales_locale_parent_id_unique" ON "cities_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "cities_locales_parent_id_idx" ON "cities_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "media_locales_locale_parent_id_unique" ON "media_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "media_locales_parent_id_idx" ON "media_locales" USING btree ("_parent_id");
  CREATE INDEX "banners_available_in_order_idx" ON "banners_available_in" USING btree ("order");
  CREATE INDEX "banners_available_in_parent_idx" ON "banners_available_in" USING btree ("parent_id");
  CREATE UNIQUE INDEX "banners_locales_locale_parent_id_unique" ON "banners_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "banners_locales_parent_id_idx" ON "banners_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "sponsors_locales_locale_parent_id_unique" ON "sponsors_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "sponsors_locales_parent_id_idx" ON "sponsors_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_available_in_order_idx" ON "pages_available_in" USING btree ("order");
  CREATE INDEX "pages_available_in_parent_idx" ON "pages_available_in" USING btree ("parent_id");
  CREATE INDEX "pages_meta_meta_image_idx" ON "pages_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "pages_locales_locale_parent_id_unique" ON "pages_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_locales_parent_id_idx" ON "pages_locales" USING btree ("_parent_id");
  CREATE INDEX "home_settings_hero_event_idx" ON "home_settings_locales" USING btree ("hero_event_id","_locale");
  CREATE UNIQUE INDEX "home_settings_locales_locale_parent_id_unique" ON "home_settings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_settings_locales_parent_id_idx" ON "home_settings_locales" USING btree ("_parent_id");
  CREATE INDEX "site_settings_meta_meta_image_idx" ON "site_settings_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "site_settings_locales_locale_parent_id_unique" ON "site_settings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_settings_locales_parent_id_idx" ON "site_settings_locales" USING btree ("_parent_id");
  CREATE INDEX "_events_v_snapshot_idx" ON "_events_v" USING btree ("snapshot");
  CREATE INDEX "_events_v_published_locale_idx" ON "_events_v" USING btree ("published_locale");
  CREATE INDEX "home_settings_quick_links_locale_idx" ON "home_settings_quick_links" USING btree ("_locale");
  CREATE INDEX "home_settings_rels_locale_idx" ON "home_settings_rels" USING btree ("locale");
  CREATE INDEX "site_settings_planning_guide_before_you_go_locale_idx" ON "site_settings_planning_guide_before_you_go" USING btree ("_locale");
  CREATE INDEX "home_settings_rels_cities_id_idx" ON "home_settings_rels" USING btree ("cities_id","locale");
  CREATE INDEX "home_settings_rels_regions_id_idx" ON "home_settings_rels" USING btree ("regions_id","locale");
`

/** The old, unlocalized columns (their values were copied above). */
const UP_DROP_OLD_COLUMNS = `
  ALTER TABLE "events_news" DROP COLUMN "tag";
  ALTER TABLE "events_news" DROP COLUMN "title";
  ALTER TABLE "events_news" DROP COLUMN "excerpt";
  ALTER TABLE "events_videos" DROP COLUMN "title";
  ALTER TABLE "events_videos" DROP COLUMN "who";
  ALTER TABLE "events_gallery" DROP COLUMN "caption";
  ALTER TABLE "events" DROP COLUMN "name";
  ALTER TABLE "events" DROP COLUMN "trade_focus";
  ALTER TABLE "events" DROP COLUMN "audience";
  ALTER TABLE "events" DROP COLUMN "organizer";
  ALTER TABLE "events" DROP COLUMN "expected_attendance";
  ALTER TABLE "events" DROP COLUMN "about";
  ALTER TABLE "events" DROP COLUMN "hub_blurb";
  ALTER TABLE "events" DROP COLUMN "meta_title";
  ALTER TABLE "events" DROP COLUMN "meta_description";
  ALTER TABLE "events" DROP COLUMN "meta_image_id";
  ALTER TABLE "events" DROP COLUMN "meta_canonical_u_r_l";
  ALTER TABLE "events" DROP COLUMN "meta_noindex";
  ALTER TABLE "events" DROP COLUMN "meta_include_in_sitemap";
  ALTER TABLE "events" DROP COLUMN "slug";
  ALTER TABLE "_events_v_version_news" DROP COLUMN "tag";
  ALTER TABLE "_events_v_version_news" DROP COLUMN "title";
  ALTER TABLE "_events_v_version_news" DROP COLUMN "excerpt";
  ALTER TABLE "_events_v_version_videos" DROP COLUMN "title";
  ALTER TABLE "_events_v_version_videos" DROP COLUMN "who";
  ALTER TABLE "_events_v_version_gallery" DROP COLUMN "caption";
  ALTER TABLE "_events_v" DROP COLUMN "version_name";
  ALTER TABLE "_events_v" DROP COLUMN "version_trade_focus";
  ALTER TABLE "_events_v" DROP COLUMN "version_audience";
  ALTER TABLE "_events_v" DROP COLUMN "version_organizer";
  ALTER TABLE "_events_v" DROP COLUMN "version_expected_attendance";
  ALTER TABLE "_events_v" DROP COLUMN "version_about";
  ALTER TABLE "_events_v" DROP COLUMN "version_hub_blurb";
  ALTER TABLE "_events_v" DROP COLUMN "version_meta_title";
  ALTER TABLE "_events_v" DROP COLUMN "version_meta_description";
  ALTER TABLE "_events_v" DROP COLUMN "version_meta_image_id";
  ALTER TABLE "_events_v" DROP COLUMN "version_meta_canonical_u_r_l";
  ALTER TABLE "_events_v" DROP COLUMN "version_meta_noindex";
  ALTER TABLE "_events_v" DROP COLUMN "version_meta_include_in_sitemap";
  ALTER TABLE "_events_v" DROP COLUMN "version_slug";
  ALTER TABLE "guides_pinned" DROP COLUMN "why";
  ALTER TABLE "guides" DROP COLUMN "title";
  ALTER TABLE "guides" DROP COLUMN "link_label";
  ALTER TABLE "guides" DROP COLUMN "tag";
  ALTER TABLE "guides" DROP COLUMN "intro";
  ALTER TABLE "guides" DROP COLUMN "slug";
  ALTER TABLE "guides" DROP COLUMN "meta_title";
  ALTER TABLE "guides" DROP COLUMN "meta_description";
  ALTER TABLE "guides" DROP COLUMN "meta_image_id";
  ALTER TABLE "guides" DROP COLUMN "meta_canonical_u_r_l";
  ALTER TABLE "guides" DROP COLUMN "meta_noindex";
  ALTER TABLE "guides" DROP COLUMN "meta_include_in_sitemap";
  ALTER TABLE "segments" DROP COLUMN "label";
  ALTER TABLE "segments" DROP COLUMN "slug";
  ALTER TABLE "segments" DROP COLUMN "description";
  ALTER TABLE "segments" DROP COLUMN "meta_title";
  ALTER TABLE "segments" DROP COLUMN "meta_description";
  ALTER TABLE "segments" DROP COLUMN "meta_image_id";
  ALTER TABLE "segments" DROP COLUMN "meta_canonical_u_r_l";
  ALTER TABLE "segments" DROP COLUMN "meta_noindex";
  ALTER TABLE "segments" DROP COLUMN "meta_include_in_sitemap";
  ALTER TABLE "regions" DROP COLUMN "name";
  ALTER TABLE "regions" DROP COLUMN "slug";
  ALTER TABLE "regions" DROP COLUMN "meta_title";
  ALTER TABLE "regions" DROP COLUMN "meta_description";
  ALTER TABLE "regions" DROP COLUMN "meta_image_id";
  ALTER TABLE "regions" DROP COLUMN "meta_canonical_u_r_l";
  ALTER TABLE "regions" DROP COLUMN "meta_noindex";
  ALTER TABLE "regions" DROP COLUMN "meta_include_in_sitemap";
  ALTER TABLE "cities" DROP COLUMN "name";
  ALTER TABLE "cities" DROP COLUMN "slug";
  ALTER TABLE "cities" DROP COLUMN "tip";
  ALTER TABLE "cities" DROP COLUMN "meta_title";
  ALTER TABLE "cities" DROP COLUMN "meta_description";
  ALTER TABLE "cities" DROP COLUMN "meta_image_id";
  ALTER TABLE "cities" DROP COLUMN "meta_canonical_u_r_l";
  ALTER TABLE "cities" DROP COLUMN "meta_noindex";
  ALTER TABLE "cities" DROP COLUMN "meta_include_in_sitemap";
  ALTER TABLE "media" DROP COLUMN "alt";
  ALTER TABLE "banners" DROP COLUMN "alt";
  ALTER TABLE "banners" DROP COLUMN "wordmark";
  ALTER TABLE "banners" DROP COLUMN "headline";
  ALTER TABLE "banners" DROP COLUMN "body";
  ALTER TABLE "banners" DROP COLUMN "button_label";
  ALTER TABLE "banners" DROP COLUMN "link_url";
  ALTER TABLE "sponsors" DROP COLUMN "name";
  ALTER TABLE "pages" DROP COLUMN "title";
  ALTER TABLE "pages" DROP COLUMN "meta_title";
  ALTER TABLE "pages" DROP COLUMN "meta_description";
  ALTER TABLE "pages" DROP COLUMN "meta_image_id";
  ALTER TABLE "pages" DROP COLUMN "meta_canonical_u_r_l";
  ALTER TABLE "pages" DROP COLUMN "meta_noindex";
  ALTER TABLE "pages" DROP COLUMN "meta_include_in_sitemap";
  ALTER TABLE "home_settings" DROP COLUMN "hero_event_id";
  ALTER TABLE "home_settings" DROP COLUMN "hero_badge";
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
  ALTER TABLE "site_settings" DROP COLUMN "site_name";
  ALTER TABLE "site_settings" DROP COLUMN "title_template";
  ALTER TABLE "site_settings" DROP COLUMN "default_title";
  ALTER TABLE "site_settings" DROP COLUMN "default_description";
  ALTER TABLE "site_settings" DROP COLUMN "organization_name";
  ALTER TABLE "site_settings" DROP COLUMN "footer_heading";
  ALTER TABLE "site_settings" DROP COLUMN "footer_subheading";
  ALTER TABLE "site_settings" DROP COLUMN "footer_disclaimer";
  ALTER TABLE "site_settings" DROP COLUMN "postal_address";
  ALTER TABLE "site_settings" DROP COLUMN "planning_guide_kicker";
  ALTER TABLE "site_settings" DROP COLUMN "planning_guide_partner_note";
  ALTER TABLE "site_settings" DROP COLUMN "meta_title";
  ALTER TABLE "site_settings" DROP COLUMN "meta_description";
  ALTER TABLE "site_settings" DROP COLUMN "meta_image_id";
  ALTER TABLE "site_settings" DROP COLUMN "meta_canonical_u_r_l";
  ALTER TABLE "site_settings" DROP COLUMN "meta_noindex";
  ALTER TABLE "site_settings" DROP COLUMN "meta_include_in_sitemap";
`

/** The old columns again, nullable until the US text is copied back. */
const DOWN_ADD_OLD_COLUMNS = `
  ALTER TABLE "events_news" ADD COLUMN "tag" varchar;
  ALTER TABLE "events_news" ADD COLUMN "title" varchar;
  ALTER TABLE "events_news" ADD COLUMN "excerpt" varchar;
  ALTER TABLE "events_videos" ADD COLUMN "title" varchar;
  ALTER TABLE "events_videos" ADD COLUMN "who" varchar;
  ALTER TABLE "events_gallery" ADD COLUMN "caption" varchar;
  ALTER TABLE "events" ADD COLUMN "name" varchar;
  ALTER TABLE "events" ADD COLUMN "trade_focus" varchar;
  ALTER TABLE "events" ADD COLUMN "audience" varchar;
  ALTER TABLE "events" ADD COLUMN "organizer" varchar;
  ALTER TABLE "events" ADD COLUMN "expected_attendance" varchar;
  ALTER TABLE "events" ADD COLUMN "about" varchar;
  ALTER TABLE "events" ADD COLUMN "hub_blurb" varchar;
  ALTER TABLE "events" ADD COLUMN "meta_title" varchar;
  ALTER TABLE "events" ADD COLUMN "meta_description" varchar;
  ALTER TABLE "events" ADD COLUMN "meta_image_id" integer;
  ALTER TABLE "events" ADD COLUMN "meta_canonical_u_r_l" varchar;
  ALTER TABLE "events" ADD COLUMN "meta_noindex" boolean DEFAULT false;
  ALTER TABLE "events" ADD COLUMN "meta_include_in_sitemap" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "slug" varchar;
  ALTER TABLE "_events_v_version_news" ADD COLUMN "tag" varchar;
  ALTER TABLE "_events_v_version_news" ADD COLUMN "title" varchar;
  ALTER TABLE "_events_v_version_news" ADD COLUMN "excerpt" varchar;
  ALTER TABLE "_events_v_version_videos" ADD COLUMN "title" varchar;
  ALTER TABLE "_events_v_version_videos" ADD COLUMN "who" varchar;
  ALTER TABLE "_events_v_version_gallery" ADD COLUMN "caption" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_name" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_trade_focus" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_audience" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_organizer" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_expected_attendance" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_about" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_hub_blurb" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_meta_title" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_meta_description" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_meta_image_id" integer;
  ALTER TABLE "_events_v" ADD COLUMN "version_meta_canonical_u_r_l" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_meta_noindex" boolean DEFAULT false;
  ALTER TABLE "_events_v" ADD COLUMN "version_meta_include_in_sitemap" boolean DEFAULT true;
  ALTER TABLE "_events_v" ADD COLUMN "version_slug" varchar;
  ALTER TABLE "guides_pinned" ADD COLUMN "why" varchar;
  ALTER TABLE "guides" ADD COLUMN "title" varchar;
  ALTER TABLE "guides" ADD COLUMN "link_label" varchar;
  ALTER TABLE "guides" ADD COLUMN "tag" varchar;
  ALTER TABLE "guides" ADD COLUMN "intro" varchar;
  ALTER TABLE "guides" ADD COLUMN "slug" varchar;
  ALTER TABLE "guides" ADD COLUMN "meta_title" varchar;
  ALTER TABLE "guides" ADD COLUMN "meta_description" varchar;
  ALTER TABLE "guides" ADD COLUMN "meta_image_id" integer;
  ALTER TABLE "guides" ADD COLUMN "meta_canonical_u_r_l" varchar;
  ALTER TABLE "guides" ADD COLUMN "meta_noindex" boolean DEFAULT false;
  ALTER TABLE "guides" ADD COLUMN "meta_include_in_sitemap" boolean DEFAULT true;
  ALTER TABLE "segments" ADD COLUMN "label" varchar;
  ALTER TABLE "segments" ADD COLUMN "slug" varchar;
  ALTER TABLE "segments" ADD COLUMN "description" varchar;
  ALTER TABLE "segments" ADD COLUMN "meta_title" varchar;
  ALTER TABLE "segments" ADD COLUMN "meta_description" varchar;
  ALTER TABLE "segments" ADD COLUMN "meta_image_id" integer;
  ALTER TABLE "segments" ADD COLUMN "meta_canonical_u_r_l" varchar;
  ALTER TABLE "segments" ADD COLUMN "meta_noindex" boolean DEFAULT false;
  ALTER TABLE "segments" ADD COLUMN "meta_include_in_sitemap" boolean DEFAULT true;
  ALTER TABLE "regions" ADD COLUMN "name" varchar;
  ALTER TABLE "regions" ADD COLUMN "slug" varchar;
  ALTER TABLE "regions" ADD COLUMN "meta_title" varchar;
  ALTER TABLE "regions" ADD COLUMN "meta_description" varchar;
  ALTER TABLE "regions" ADD COLUMN "meta_image_id" integer;
  ALTER TABLE "regions" ADD COLUMN "meta_canonical_u_r_l" varchar;
  ALTER TABLE "regions" ADD COLUMN "meta_noindex" boolean DEFAULT false;
  ALTER TABLE "regions" ADD COLUMN "meta_include_in_sitemap" boolean DEFAULT true;
  ALTER TABLE "cities" ADD COLUMN "name" varchar;
  ALTER TABLE "cities" ADD COLUMN "slug" varchar;
  ALTER TABLE "cities" ADD COLUMN "tip" varchar;
  ALTER TABLE "cities" ADD COLUMN "meta_title" varchar;
  ALTER TABLE "cities" ADD COLUMN "meta_description" varchar;
  ALTER TABLE "cities" ADD COLUMN "meta_image_id" integer;
  ALTER TABLE "cities" ADD COLUMN "meta_canonical_u_r_l" varchar;
  ALTER TABLE "cities" ADD COLUMN "meta_noindex" boolean DEFAULT false;
  ALTER TABLE "cities" ADD COLUMN "meta_include_in_sitemap" boolean DEFAULT true;
  ALTER TABLE "media" ADD COLUMN "alt" varchar;
  ALTER TABLE "banners" ADD COLUMN "alt" varchar;
  ALTER TABLE "banners" ADD COLUMN "wordmark" varchar;
  ALTER TABLE "banners" ADD COLUMN "headline" varchar;
  ALTER TABLE "banners" ADD COLUMN "body" varchar;
  ALTER TABLE "banners" ADD COLUMN "button_label" varchar;
  ALTER TABLE "banners" ADD COLUMN "link_url" varchar;
  ALTER TABLE "sponsors" ADD COLUMN "name" varchar;
  ALTER TABLE "pages" ADD COLUMN "title" varchar;
  ALTER TABLE "pages" ADD COLUMN "meta_title" varchar;
  ALTER TABLE "pages" ADD COLUMN "meta_description" varchar;
  ALTER TABLE "pages" ADD COLUMN "meta_image_id" integer;
  ALTER TABLE "pages" ADD COLUMN "meta_canonical_u_r_l" varchar;
  ALTER TABLE "pages" ADD COLUMN "meta_noindex" boolean DEFAULT false;
  ALTER TABLE "pages" ADD COLUMN "meta_include_in_sitemap" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "hero_event_id" integer;
  ALTER TABLE "home_settings" ADD COLUMN "hero_badge" varchar DEFAULT 'Most anticipated';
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
  ALTER TABLE "site_settings" ADD COLUMN "site_name" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "title_template" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "default_title" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "default_description" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "organization_name" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "footer_heading" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "footer_subheading" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "footer_disclaimer" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "postal_address" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "planning_guide_kicker" varchar DEFAULT 'Construction Owners · 2027 event planning guide';
  ALTER TABLE "site_settings" ADD COLUMN "planning_guide_partner_note" varchar DEFAULT 'Construction Owners is the official media partner. Find news, interviews and photos on the event page.';
  ALTER TABLE "site_settings" ADD COLUMN "meta_title" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "meta_description" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "meta_image_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "meta_canonical_u_r_l" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "meta_noindex" boolean DEFAULT false;
  ALTER TABLE "site_settings" ADD COLUMN "meta_include_in_sitemap" boolean DEFAULT true;
`

/** Required old columns. */
const DOWN_SET_NOT_NULL = `
  ALTER TABLE "guides" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "guides" ALTER COLUMN "link_label" SET NOT NULL;
  ALTER TABLE "guides" ALTER COLUMN "tag" SET NOT NULL;
  ALTER TABLE "guides" ALTER COLUMN "intro" SET NOT NULL;
  ALTER TABLE "guides" ALTER COLUMN "slug" SET NOT NULL;
  ALTER TABLE "segments" ALTER COLUMN "label" SET NOT NULL;
  ALTER TABLE "segments" ALTER COLUMN "slug" SET NOT NULL;
  ALTER TABLE "regions" ALTER COLUMN "name" SET NOT NULL;
  ALTER TABLE "regions" ALTER COLUMN "slug" SET NOT NULL;
  ALTER TABLE "cities" ALTER COLUMN "name" SET NOT NULL;
  ALTER TABLE "cities" ALTER COLUMN "slug" SET NOT NULL;
  ALTER TABLE "media" ALTER COLUMN "alt" SET NOT NULL;
  ALTER TABLE "sponsors" ALTER COLUMN "name" SET NOT NULL;
  ALTER TABLE "pages" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "site_settings" ALTER COLUMN "site_name" SET NOT NULL;
  ALTER TABLE "site_settings" ALTER COLUMN "title_template" SET NOT NULL;
  ALTER TABLE "site_settings" ALTER COLUMN "default_title" SET NOT NULL;
  ALTER TABLE "site_settings" ALTER COLUMN "default_description" SET NOT NULL;
  ALTER TABLE "site_settings" ALTER COLUMN "organization_name" SET NOT NULL;
  ALTER TABLE "site_settings" ALTER COLUMN "footer_heading" SET NOT NULL;
  ALTER TABLE "site_settings" ALTER COLUMN "footer_subheading" SET NOT NULL;
  ALTER TABLE "site_settings" ALTER COLUMN "footer_disclaimer" SET NOT NULL;
`

/** Drop the locale tables, columns and types; restore the old indexes and keys. */
const DOWN_REST = `
  ALTER TABLE "events_news_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_videos_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_gallery_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_available_in" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_events_v_version_news_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_events_v_version_videos_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_events_v_version_gallery_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_events_v_version_available_in" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_events_v_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_pinned_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_available_in" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "guides_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "segments_available_in" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "segments_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "regions_available_in" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "regions_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cities_available_in" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cities_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "media_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "banners_available_in" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "banners_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sponsors_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_available_in" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_settings_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "events_news_locales" CASCADE;
  DROP TABLE "events_videos_locales" CASCADE;
  DROP TABLE "events_gallery_locales" CASCADE;
  DROP TABLE "events_available_in" CASCADE;
  DROP TABLE "events_locales" CASCADE;
  DROP TABLE "_events_v_version_news_locales" CASCADE;
  DROP TABLE "_events_v_version_videos_locales" CASCADE;
  DROP TABLE "_events_v_version_gallery_locales" CASCADE;
  DROP TABLE "_events_v_version_available_in" CASCADE;
  DROP TABLE "_events_v_locales" CASCADE;
  DROP TABLE "guides_pinned_locales" CASCADE;
  DROP TABLE "guides_available_in" CASCADE;
  DROP TABLE "guides_locales" CASCADE;
  DROP TABLE "segments_available_in" CASCADE;
  DROP TABLE "segments_locales" CASCADE;
  DROP TABLE "regions_available_in" CASCADE;
  DROP TABLE "regions_locales" CASCADE;
  DROP TABLE "cities_available_in" CASCADE;
  DROP TABLE "cities_locales" CASCADE;
  DROP TABLE "media_locales" CASCADE;
  DROP TABLE "banners_available_in" CASCADE;
  DROP TABLE "banners_locales" CASCADE;
  DROP TABLE "sponsors_locales" CASCADE;
  DROP TABLE "pages_available_in" CASCADE;
  DROP TABLE "pages_locales" CASCADE;
  DROP TABLE "home_settings_locales" CASCADE;
  DROP TABLE "site_settings_locales" CASCADE;
  DROP INDEX "_events_v_snapshot_idx";
  DROP INDEX "_events_v_published_locale_idx";
  DROP INDEX "home_settings_quick_links_locale_idx";
  DROP INDEX "home_settings_rels_locale_idx";
  DROP INDEX "site_settings_planning_guide_before_you_go_locale_idx";
  DROP INDEX "home_settings_rels_cities_id_idx";
  DROP INDEX "home_settings_rels_regions_id_idx";
  ALTER TABLE "events" ADD CONSTRAINT "events_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "guides" ADD CONSTRAINT "guides_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "segments" ADD CONSTRAINT "segments_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "regions" ADD CONSTRAINT "regions_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cities" ADD CONSTRAINT "cities_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_settings" ADD CONSTRAINT "home_settings_hero_event_id_events_id_fk" FOREIGN KEY ("hero_event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "events_meta_meta_image_idx" ON "events" USING btree ("meta_image_id");
  CREATE UNIQUE INDEX "events_slug_idx" ON "events" USING btree ("slug");
  CREATE INDEX "_events_v_version_meta_version_meta_image_idx" ON "_events_v" USING btree ("version_meta_image_id");
  CREATE INDEX "_events_v_version_version_slug_idx" ON "_events_v" USING btree ("version_slug");
  CREATE UNIQUE INDEX "guides_slug_idx" ON "guides" USING btree ("slug");
  CREATE INDEX "guides_meta_meta_image_idx" ON "guides" USING btree ("meta_image_id");
  CREATE UNIQUE INDEX "segments_slug_idx" ON "segments" USING btree ("slug");
  CREATE INDEX "segments_meta_meta_image_idx" ON "segments" USING btree ("meta_image_id");
  CREATE UNIQUE INDEX "regions_slug_idx" ON "regions" USING btree ("slug");
  CREATE INDEX "regions_meta_meta_image_idx" ON "regions" USING btree ("meta_image_id");
  CREATE UNIQUE INDEX "cities_slug_idx" ON "cities" USING btree ("slug");
  CREATE INDEX "cities_meta_meta_image_idx" ON "cities" USING btree ("meta_image_id");
  CREATE INDEX "pages_meta_meta_image_idx" ON "pages" USING btree ("meta_image_id");
  CREATE INDEX "home_settings_hero_event_idx" ON "home_settings" USING btree ("hero_event_id");
  CREATE INDEX "site_settings_meta_meta_image_idx" ON "site_settings" USING btree ("meta_image_id");
  CREATE INDEX "home_settings_rels_cities_id_idx" ON "home_settings_rels" USING btree ("cities_id");
  CREATE INDEX "home_settings_rels_regions_id_idx" ON "home_settings_rels" USING btree ("regions_id");
  ALTER TABLE "events" DROP COLUMN "show_on_hub_tiles_us";
  ALTER TABLE "events" DROP COLUMN "show_on_hub_tiles_ca";
  ALTER TABLE "events" DROP COLUMN "show_on_news_us";
  ALTER TABLE "events" DROP COLUMN "show_on_news_ca";
  ALTER TABLE "events" DROP COLUMN "show_on_videos_us";
  ALTER TABLE "events" DROP COLUMN "show_on_videos_ca";
  ALTER TABLE "events" DROP COLUMN "show_on_gallery_us";
  ALTER TABLE "events" DROP COLUMN "show_on_gallery_ca";
  ALTER TABLE "events" DROP COLUMN "show_on_banner_us";
  ALTER TABLE "events" DROP COLUMN "show_on_banner_ca";
  ALTER TABLE "events" DROP COLUMN "show_on_related_us";
  ALTER TABLE "events" DROP COLUMN "show_on_related_ca";
  ALTER TABLE "_events_v" DROP COLUMN "version_show_on_hub_tiles_us";
  ALTER TABLE "_events_v" DROP COLUMN "version_show_on_hub_tiles_ca";
  ALTER TABLE "_events_v" DROP COLUMN "version_show_on_news_us";
  ALTER TABLE "_events_v" DROP COLUMN "version_show_on_news_ca";
  ALTER TABLE "_events_v" DROP COLUMN "version_show_on_videos_us";
  ALTER TABLE "_events_v" DROP COLUMN "version_show_on_videos_ca";
  ALTER TABLE "_events_v" DROP COLUMN "version_show_on_gallery_us";
  ALTER TABLE "_events_v" DROP COLUMN "version_show_on_gallery_ca";
  ALTER TABLE "_events_v" DROP COLUMN "version_show_on_banner_us";
  ALTER TABLE "_events_v" DROP COLUMN "version_show_on_banner_ca";
  ALTER TABLE "_events_v" DROP COLUMN "version_show_on_related_us";
  ALTER TABLE "_events_v" DROP COLUMN "version_show_on_related_ca";
  ALTER TABLE "_events_v" DROP COLUMN "snapshot";
  ALTER TABLE "_events_v" DROP COLUMN "published_locale";
  ALTER TABLE "home_settings_quick_links" DROP COLUMN "_locale";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_featured_us";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_featured_ca";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_top10_us";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_top10_ca";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_segments_us";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_segments_ca";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_upcoming_us";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_upcoming_ca";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_banner_us";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_banner_ca";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_states_us";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_states_ca";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_months_us";
  ALTER TABLE "home_settings" DROP COLUMN "show_on_months_ca";
  ALTER TABLE "home_settings_rels" DROP COLUMN "locale";
  ALTER TABLE "site_settings_planning_guide_before_you_go" DROP COLUMN "_locale";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_segment_intro_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_segment_intro_ca";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_state_intro_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_state_intro_ca";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_city_intro_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_city_intro_ca";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_month_intro_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_month_intro_ca";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_guide_intro_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_guide_intro_ca";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_guides_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_guides_ca";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_segments_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_segments_ca";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_states_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_states_ca";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_cities_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_cities_ca";
  DROP TYPE "public"."_locales";
  DROP TYPE "public"."enum_events_available_in";
  DROP TYPE "public"."enum__events_v_version_available_in";
  DROP TYPE "public"."enum__events_v_published_locale";
  DROP TYPE "public"."enum_guides_available_in";
  DROP TYPE "public"."enum_segments_available_in";
  DROP TYPE "public"."enum_regions_available_in";
  DROP TYPE "public"."enum_cities_available_in";
  DROP TYPE "public"."enum_banners_available_in";
  DROP TYPE "public"."enum_pages_available_in";
`
