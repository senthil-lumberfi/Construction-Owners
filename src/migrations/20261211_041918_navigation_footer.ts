import { randomBytes } from 'node:crypto'

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * New "Navigation & footer" global, prefilled so the header and footer look exactly as
 * before (raw SQL, so it also runs on an empty database):
 * - header links: the four pages, with the labels the site showed (US; Canada inherits)
 * - automatic columns: headings as shown per site; "Show column" from Site settings'
 *   footer "Show on" switches; states pinned from Home settings' footer states (per
 *   site, as many as there were); cities pinned from the featured cities (first 9, as
 *   the footer showed); guides with "Show in footer" unticked are hidden
 * - social links: moved from Site settings (US; Canada inherits)
 * Custom columns, bottom links and the copyright line start empty (the footer had none).
 * Canada values are written only where they differed from the US.
 */
const HEADER_LINKS = [
  ['Explore', 'home'],
  ['All events', 'events'],
  ['Calendar', 'calendar'],
  ['My events', 'my-events'],
] as const
const HEADINGS = {
  us: {
    guides: 'Popular guides',
    segments: 'By segment',
    states: 'By state and province',
    cities: 'By city',
  },
  ca: { states: 'By province and state' },
}
const COLUMNS = ['guides', 'segments', 'states', 'cities'] as const
const CITIES_SHOWN = 9

type Db = MigrateUpArgs['db']
type Row = Record<string, unknown>

const hex = () => randomBytes(12).toString('hex')

async function prefill(db: Db) {
  const [nav] = (
    await db.execute(
      sql`INSERT INTO "navigation" ("updated_at", "created_at") VALUES (now(), now()) RETURNING "id"`,
    )
  ).rows as { id: number }[]
  const id = nav.id

  for (const [i, [label, page]] of HEADER_LINKS.entries()) {
    await db.execute(sql`
      INSERT INTO "navigation_header_links" ("_order", "_parent_id", "_locale", "id", "label", "link_type", "page", "new_tab")
      VALUES (${i + 1}, ${id}, 'us', ${hex()}, ${label}, 'page', ${page}, false)`)
  }

  const [site] = (await db.execute(sql`SELECT * FROM "site_settings" LIMIT 1`)).rows as Row[]
  const shown = (col: string, locale: 'us' | 'ca') =>
    site ? site[`show_on_footer_${col}_${locale}`] !== false : true

  const rels = async (path: string, locale: string, column: string) =>
    (
      await db.execute(sql`
        SELECT ${sql.raw(`"${column}"`)} AS "id" FROM "home_settings_rels"
        WHERE "path" = ${path} AND "locale" = ${locale} AND ${sql.raw(`"${column}"`)} IS NOT NULL
        ORDER BY "order"`)
    ).rows.map((r) => (r as { id: number }).id)
  const states = {
    us: await rels('footerStates', 'us', 'regions_id'),
    ca: await rels('footerStates', 'ca', 'regions_id'),
  }
  const cities = {
    us: await rels('featuredCities', 'us', 'cities_id'),
    ca: await rels('featuredCities', 'ca', 'cities_id'),
  }

  // US: every value. Canada: only what differs (null inherits the US value).
  const us = {
    show: Object.fromEntries(COLUMNS.map((c) => [c, shown(c, 'us')])),
    heading: HEADINGS.us as Record<string, string>,
    max: {
      states: states.us.length || null,
      cities: cities.us.length ? CITIES_SHOWN : null,
    } as Record<string, number | null>,
  }
  const caShow = (c: string) => (shown(c, 'ca') === us.show[c] ? null : shown(c, 'ca'))
  const caStatesMax =
    states.ca.length && states.ca.length !== us.max.states ? states.ca.length : null
  const caCitiesMax = cities.ca.length && !us.max.cities ? CITIES_SHOWN : null
  const s = site ?? {}

  await db.execute(sql`
    INSERT INTO "navigation_locales" (
      "_locale", "_parent_id",
      "auto_columns_guides_show", "auto_columns_guides_heading", "auto_columns_guides_max_items", "auto_columns_guides_sort",
      "auto_columns_segments_show", "auto_columns_segments_heading", "auto_columns_segments_max_items", "auto_columns_segments_sort",
      "auto_columns_states_show", "auto_columns_states_heading", "auto_columns_states_max_items", "auto_columns_states_sort",
      "auto_columns_cities_show", "auto_columns_cities_heading", "auto_columns_cities_max_items", "auto_columns_cities_sort",
      "social_linkedin", "social_x", "social_facebook", "social_instagram", "social_youtube", "copyright"
    ) VALUES
    ('us', ${id},
      ${us.show.guides}, ${us.heading.guides}, NULL, 'current',
      ${us.show.segments}, ${us.heading.segments}, NULL, 'current',
      ${us.show.states}, ${us.heading.states}, ${us.max.states}, 'current',
      ${us.show.cities}, ${us.heading.cities}, ${us.max.cities}, 'current',
      ${(s.social_linkedin as string) ?? null}, ${(s.social_x as string) ?? null},
      ${(s.social_facebook as string) ?? null}, ${(s.social_instagram as string) ?? null},
      ${(s.social_youtube as string) ?? null}, NULL),
    ('ca', ${id},
      ${caShow('guides')}, NULL, NULL, NULL,
      ${caShow('segments')}, NULL, NULL, NULL,
      ${caShow('states')}, ${HEADINGS.ca.states}, ${caStatesMax}, NULL,
      ${caShow('cities')}, NULL, ${caCitiesMax}, NULL,
      NULL, NULL, NULL, NULL, NULL, NULL)`)

  const pin = async (path: string, column: string, locale: string, ids: number[]) => {
    for (const [i, rel] of ids.entries()) {
      await db.execute(sql`
        INSERT INTO "navigation_rels" ("order", "parent_id", "path", "locale", ${sql.raw(`"${column}"`)})
        VALUES (${i + 1}, ${id}, ${path}, ${locale}, ${rel})`)
    }
  }
  await pin('autoColumns.states.pin', 'regions_id', 'us', states.us)
  await pin('autoColumns.states.pin', 'regions_id', 'ca', states.ca)
  await pin('autoColumns.cities.pin', 'cities_id', 'us', cities.us)
  await pin('autoColumns.cities.pin', 'cities_id', 'ca', cities.ca)

  const hiddenGuides = (
    await db.execute(
      sql`SELECT "id" FROM "guides" WHERE "show_in_footer" = false ORDER BY "sort_order", "id"`,
    )
  ).rows.map((r) => (r as { id: number }).id)
  await pin('autoColumns.guides.hide', 'guides_id', 'us', hiddenGuides)
}

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_navigation_header_links_link_type" AS ENUM('page', 'custom');
  CREATE TYPE "public"."enum_navigation_header_links_page" AS ENUM('home', 'events', 'calendar', 'my-events');
  CREATE TYPE "public"."enum_navigation_auto_columns_guides_sort" AS ENUM('current', 'az', 'events');
  CREATE TYPE "public"."enum_navigation_auto_columns_segments_sort" AS ENUM('current', 'az', 'events');
  CREATE TYPE "public"."enum_navigation_auto_columns_states_sort" AS ENUM('current', 'az', 'events');
  CREATE TYPE "public"."enum_navigation_auto_columns_cities_sort" AS ENUM('current', 'az', 'events');
  CREATE TABLE "navigation_header_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"link_type" "enum_navigation_header_links_link_type" DEFAULT 'page',
  	"page" "enum_navigation_header_links_page",
  	"url" varchar,
  	"new_tab" boolean DEFAULT false
  );
  
  CREATE TABLE "navigation_footer_columns_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"url" varchar,
  	"new_tab" boolean DEFAULT false
  );
  
  CREATE TABLE "navigation_footer_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar NOT NULL
  );
  
  CREATE TABLE "navigation_bottom_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"url" varchar
  );
  
  CREATE TABLE "navigation" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "navigation_locales" (
  	"auto_columns_guides_show" boolean DEFAULT true,
  	"auto_columns_guides_heading" varchar,
  	"auto_columns_guides_max_items" numeric,
  	"auto_columns_guides_sort" "enum_navigation_auto_columns_guides_sort" DEFAULT 'current',
  	"auto_columns_segments_show" boolean DEFAULT true,
  	"auto_columns_segments_heading" varchar,
  	"auto_columns_segments_max_items" numeric,
  	"auto_columns_segments_sort" "enum_navigation_auto_columns_segments_sort" DEFAULT 'current',
  	"auto_columns_states_show" boolean DEFAULT true,
  	"auto_columns_states_heading" varchar,
  	"auto_columns_states_max_items" numeric,
  	"auto_columns_states_sort" "enum_navigation_auto_columns_states_sort" DEFAULT 'current',
  	"auto_columns_cities_show" boolean DEFAULT true,
  	"auto_columns_cities_heading" varchar,
  	"auto_columns_cities_max_items" numeric,
  	"auto_columns_cities_sort" "enum_navigation_auto_columns_cities_sort" DEFAULT 'current',
  	"social_linkedin" varchar,
  	"social_x" varchar,
  	"social_facebook" varchar,
  	"social_instagram" varchar,
  	"social_youtube" varchar,
  	"copyright" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "navigation_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"locale" "_locales",
  	"guides_id" integer,
  	"segments_id" integer,
  	"regions_id" integer,
  	"cities_id" integer
  );
  
  ALTER TABLE "home_settings_rels" DROP CONSTRAINT "home_settings_rels_regions_fk";
  
  DROP INDEX "home_settings_rels_regions_id_idx";
  ALTER TABLE "navigation_header_links" ADD CONSTRAINT "navigation_header_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_footer_columns_links" ADD CONSTRAINT "navigation_footer_columns_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation_footer_columns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_footer_columns" ADD CONSTRAINT "navigation_footer_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_bottom_links" ADD CONSTRAINT "navigation_bottom_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_locales" ADD CONSTRAINT "navigation_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_rels" ADD CONSTRAINT "navigation_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_rels" ADD CONSTRAINT "navigation_rels_guides_fk" FOREIGN KEY ("guides_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_rels" ADD CONSTRAINT "navigation_rels_segments_fk" FOREIGN KEY ("segments_id") REFERENCES "public"."segments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_rels" ADD CONSTRAINT "navigation_rels_regions_fk" FOREIGN KEY ("regions_id") REFERENCES "public"."regions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_rels" ADD CONSTRAINT "navigation_rels_cities_fk" FOREIGN KEY ("cities_id") REFERENCES "public"."cities"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "navigation_header_links_order_idx" ON "navigation_header_links" USING btree ("_order");
  CREATE INDEX "navigation_header_links_parent_id_idx" ON "navigation_header_links" USING btree ("_parent_id");
  CREATE INDEX "navigation_header_links_locale_idx" ON "navigation_header_links" USING btree ("_locale");
  CREATE INDEX "navigation_footer_columns_links_order_idx" ON "navigation_footer_columns_links" USING btree ("_order");
  CREATE INDEX "navigation_footer_columns_links_parent_id_idx" ON "navigation_footer_columns_links" USING btree ("_parent_id");
  CREATE INDEX "navigation_footer_columns_links_locale_idx" ON "navigation_footer_columns_links" USING btree ("_locale");
  CREATE INDEX "navigation_footer_columns_order_idx" ON "navigation_footer_columns" USING btree ("_order");
  CREATE INDEX "navigation_footer_columns_parent_id_idx" ON "navigation_footer_columns" USING btree ("_parent_id");
  CREATE INDEX "navigation_footer_columns_locale_idx" ON "navigation_footer_columns" USING btree ("_locale");
  CREATE INDEX "navigation_bottom_links_order_idx" ON "navigation_bottom_links" USING btree ("_order");
  CREATE INDEX "navigation_bottom_links_parent_id_idx" ON "navigation_bottom_links" USING btree ("_parent_id");
  CREATE INDEX "navigation_bottom_links_locale_idx" ON "navigation_bottom_links" USING btree ("_locale");
  CREATE UNIQUE INDEX "navigation_locales_locale_parent_id_unique" ON "navigation_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "navigation_locales_parent_id_idx" ON "navigation_locales" USING btree ("_parent_id");
  CREATE INDEX "navigation_rels_order_idx" ON "navigation_rels" USING btree ("order");
  CREATE INDEX "navigation_rels_parent_idx" ON "navigation_rels" USING btree ("parent_id");
  CREATE INDEX "navigation_rels_path_idx" ON "navigation_rels" USING btree ("path");
  CREATE INDEX "navigation_rels_locale_idx" ON "navigation_rels" USING btree ("locale");
  CREATE INDEX "navigation_rels_guides_id_idx" ON "navigation_rels" USING btree ("guides_id","locale");
  CREATE INDEX "navigation_rels_segments_id_idx" ON "navigation_rels" USING btree ("segments_id","locale");
  CREATE INDEX "navigation_rels_regions_id_idx" ON "navigation_rels" USING btree ("regions_id","locale");
  CREATE INDEX "navigation_rels_cities_id_idx" ON "navigation_rels" USING btree ("cities_id","locale");
`)
  await prefill(db)
  await db.execute(sql`
  DELETE FROM "home_settings_rels" WHERE "path" = 'footerStates';
  ALTER TABLE "guides" DROP COLUMN "show_in_footer";
  ALTER TABLE "home_settings_rels" DROP COLUMN "regions_id";
  ALTER TABLE "site_settings" DROP COLUMN "social_linkedin";
  ALTER TABLE "site_settings" DROP COLUMN "social_x";
  ALTER TABLE "site_settings" DROP COLUMN "social_facebook";
  ALTER TABLE "site_settings" DROP COLUMN "social_instagram";
  ALTER TABLE "site_settings" DROP COLUMN "social_youtube";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_guides_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_guides_ca";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_segments_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_segments_ca";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_states_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_states_ca";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_cities_us";
  ALTER TABLE "site_settings" DROP COLUMN "show_on_footer_cities_ca";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "navigation_header_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "navigation_footer_columns_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "navigation_footer_columns" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "navigation_bottom_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "navigation" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "navigation_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "navigation_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "navigation_header_links" CASCADE;
  DROP TABLE "navigation_footer_columns_links" CASCADE;
  DROP TABLE "navigation_footer_columns" CASCADE;
  DROP TABLE "navigation_bottom_links" CASCADE;
  DROP TABLE "navigation" CASCADE;
  DROP TABLE "navigation_locales" CASCADE;
  DROP TABLE "navigation_rels" CASCADE;
  ALTER TABLE "guides" ADD COLUMN "show_in_footer" boolean DEFAULT true;
  ALTER TABLE "home_settings_rels" ADD COLUMN "regions_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "social_linkedin" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "social_x" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "social_facebook" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "social_instagram" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "social_youtube" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_guides_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_guides_ca" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_segments_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_segments_ca" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_states_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_states_ca" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_cities_us" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "show_on_footer_cities_ca" boolean DEFAULT true;
  ALTER TABLE "home_settings_rels" ADD CONSTRAINT "home_settings_rels_regions_fk" FOREIGN KEY ("regions_id") REFERENCES "public"."regions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "home_settings_rels_regions_id_idx" ON "home_settings_rels" USING btree ("regions_id","locale");
  DROP TYPE "public"."enum_navigation_header_links_link_type";
  DROP TYPE "public"."enum_navigation_header_links_page";
  DROP TYPE "public"."enum_navigation_auto_columns_guides_sort";
  DROP TYPE "public"."enum_navigation_auto_columns_segments_sort";
  DROP TYPE "public"."enum_navigation_auto_columns_states_sort";
  DROP TYPE "public"."enum_navigation_auto_columns_cities_sort";`)
}
