import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Banner rotation, step 2: drops the per-page targeting (page types, specific items,
 * position), priority, the old image columns and Site settings → Banner rotation.
 * Deployed after step 1 (20261204_101814_banner_weight) was live, so the running code
 * never reads a dropped column.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "banners_page_types" CASCADE;
  DROP TABLE IF EXISTS "banners_rels" CASCADE;
  ALTER TABLE "banners" DROP CONSTRAINT IF EXISTS "banners_desktop_image_id_media_id_fk";
  ALTER TABLE "banners" DROP CONSTRAINT IF EXISTS "banners_mobile_image_id_media_id_fk";
  DROP INDEX IF EXISTS "banners_desktop_image_idx";
  DROP INDEX IF EXISTS "banners_mobile_image_idx";
  ALTER TABLE "banners" DROP COLUMN IF EXISTS "desktop_image_id";
  ALTER TABLE "banners" DROP COLUMN IF EXISTS "mobile_image_id";
  ALTER TABLE "banners" DROP COLUMN IF EXISTS "position";
  ALTER TABLE "banners" DROP COLUMN IF EXISTS "priority";
  ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "banner_rotation";
  DROP TYPE IF EXISTS "public"."enum_banners_page_types";
  DROP TYPE IF EXISTS "public"."enum_banners_position";
  DROP TYPE IF EXISTS "public"."enum_site_settings_banner_rotation";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_banners_page_types" AS ENUM('home', 'events', 'event', 'segment', 'state', 'city', 'month', 'guide', 'calendar', 'my-events');
  CREATE TYPE "public"."enum_banners_position" AS ENUM('default', 'below-hero', 'mid-page', 'above-footer', 'event-sidebar');
  CREATE TYPE "public"."enum_site_settings_banner_rotation" AS ENUM('priority', 'random');
  CREATE TABLE "banners_page_types" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_banners_page_types",
  	"id" serial PRIMARY KEY NOT NULL
  );
  CREATE TABLE "banners_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"events_id" integer,
  	"segments_id" integer,
  	"regions_id" integer,
  	"cities_id" integer,
  	"guides_id" integer
  );
  ALTER TABLE "banners" ADD COLUMN "desktop_image_id" integer;
  ALTER TABLE "banners" ADD COLUMN "mobile_image_id" integer;
  ALTER TABLE "banners" ADD COLUMN "position" "enum_banners_position" DEFAULT 'default' NOT NULL;
  ALTER TABLE "banners" ADD COLUMN "priority" numeric DEFAULT 0 NOT NULL;
  ALTER TABLE "site_settings" ADD COLUMN "banner_rotation" "enum_site_settings_banner_rotation" DEFAULT 'priority' NOT NULL;
  ALTER TABLE "banners_page_types" ADD CONSTRAINT "banners_page_types_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_events_fk" FOREIGN KEY ("events_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_segments_fk" FOREIGN KEY ("segments_id") REFERENCES "public"."segments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_regions_fk" FOREIGN KEY ("regions_id") REFERENCES "public"."regions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_cities_fk" FOREIGN KEY ("cities_id") REFERENCES "public"."cities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_guides_fk" FOREIGN KEY ("guides_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "banners_page_types_order_idx" ON "banners_page_types" USING btree ("order");
  CREATE INDEX "banners_page_types_parent_idx" ON "banners_page_types" USING btree ("parent_id");
  CREATE INDEX "banners_rels_order_idx" ON "banners_rels" USING btree ("order");
  CREATE INDEX "banners_rels_parent_idx" ON "banners_rels" USING btree ("parent_id");
  CREATE INDEX "banners_rels_path_idx" ON "banners_rels" USING btree ("path");
  CREATE INDEX "banners_rels_events_id_idx" ON "banners_rels" USING btree ("events_id");
  CREATE INDEX "banners_rels_segments_id_idx" ON "banners_rels" USING btree ("segments_id");
  CREATE INDEX "banners_rels_regions_id_idx" ON "banners_rels" USING btree ("regions_id");
  CREATE INDEX "banners_rels_cities_id_idx" ON "banners_rels" USING btree ("cities_id");
  CREATE INDEX "banners_rels_guides_id_idx" ON "banners_rels" USING btree ("guides_id");
  ALTER TABLE "banners" ADD CONSTRAINT "banners_desktop_image_id_media_id_fk" FOREIGN KEY ("desktop_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_mobile_image_id_media_id_fk" FOREIGN KEY ("mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "banners_desktop_image_idx" ON "banners" USING btree ("desktop_image_id");
  CREATE INDEX "banners_mobile_image_idx" ON "banners" USING btree ("mobile_image_id");
  -- Every banner shows on the design's pages again, in the design's spot.
  INSERT INTO "banners_page_types" ("order", "parent_id", "value")
    SELECT t.o, b.id, t.v::"enum_banners_page_types"
    FROM "banners" b,
      unnest(ARRAY['home', 'segment', 'state', 'city', 'month', 'guide', 'event']) WITH ORDINALITY AS t(v, o);`)
}
