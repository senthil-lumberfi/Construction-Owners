import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_banners_page_types" AS ENUM('home', 'events', 'event', 'segment', 'state', 'city', 'month', 'guide', 'calendar', 'my-events');
  CREATE TYPE "public"."enum_banners_kind" AS ENUM('image', 'text');
  CREATE TYPE "public"."enum_banners_position" AS ENUM('default', 'below-hero', 'mid-page', 'above-footer', 'event-sidebar');
  CREATE TYPE "public"."enum_site_settings_banner_rotation" AS ENUM('priority', 'random');
  CREATE TABLE "banners_page_types" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_banners_page_types",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "banners" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"sponsor_id" integer,
  	"kind" "enum_banners_kind" DEFAULT 'image' NOT NULL,
  	"desktop_image_id" integer,
  	"mobile_image_id" integer,
  	"alt" varchar,
  	"wordmark" varchar,
  	"headline" varchar,
  	"body" varchar,
  	"button_label" varchar,
  	"link_url" varchar,
  	"new_tab" boolean DEFAULT false,
  	"show_label" boolean DEFAULT true,
  	"position" "enum_banners_position" DEFAULT 'default' NOT NULL,
  	"active" boolean DEFAULT true,
  	"start_date" timestamp(3) with time zone,
  	"end_date" timestamp(3) with time zone,
  	"priority" numeric DEFAULT 0 NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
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
  
  ALTER TABLE "sponsors" ALTER COLUMN "wordmark" DROP NOT NULL;
  ALTER TABLE "sponsors" ALTER COLUMN "headline" DROP NOT NULL;
  ALTER TABLE "sponsors" ALTER COLUMN "body" DROP NOT NULL;
  ALTER TABLE "sponsors" ALTER COLUMN "cta_label" DROP NOT NULL;
  ALTER TABLE "sponsors" ALTER COLUMN "url" DROP NOT NULL;
  ALTER TABLE "sponsors" ALTER COLUMN "active" DROP DEFAULT;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "banners_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "banner_rotation" "enum_site_settings_banner_rotation" DEFAULT 'priority' NOT NULL;
  ALTER TABLE "banners_page_types" ADD CONSTRAINT "banners_page_types_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_sponsor_id_sponsors_id_fk" FOREIGN KEY ("sponsor_id") REFERENCES "public"."sponsors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_desktop_image_id_media_id_fk" FOREIGN KEY ("desktop_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_mobile_image_id_media_id_fk" FOREIGN KEY ("mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_events_fk" FOREIGN KEY ("events_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_segments_fk" FOREIGN KEY ("segments_id") REFERENCES "public"."segments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_regions_fk" FOREIGN KEY ("regions_id") REFERENCES "public"."regions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_cities_fk" FOREIGN KEY ("cities_id") REFERENCES "public"."cities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_guides_fk" FOREIGN KEY ("guides_id") REFERENCES "public"."guides"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "banners_page_types_order_idx" ON "banners_page_types" USING btree ("order");
  CREATE INDEX "banners_page_types_parent_idx" ON "banners_page_types" USING btree ("parent_id");
  CREATE INDEX "banners_sponsor_idx" ON "banners" USING btree ("sponsor_id");
  CREATE INDEX "banners_desktop_image_idx" ON "banners" USING btree ("desktop_image_id");
  CREATE INDEX "banners_mobile_image_idx" ON "banners" USING btree ("mobile_image_id");
  CREATE INDEX "banners_updated_at_idx" ON "banners" USING btree ("updated_at");
  CREATE INDEX "banners_created_at_idx" ON "banners" USING btree ("created_at");
  CREATE INDEX "banners_rels_order_idx" ON "banners_rels" USING btree ("order");
  CREATE INDEX "banners_rels_parent_idx" ON "banners_rels" USING btree ("parent_id");
  CREATE INDEX "banners_rels_path_idx" ON "banners_rels" USING btree ("path");
  CREATE INDEX "banners_rels_events_id_idx" ON "banners_rels" USING btree ("events_id");
  CREATE INDEX "banners_rels_segments_id_idx" ON "banners_rels" USING btree ("segments_id");
  CREATE INDEX "banners_rels_regions_id_idx" ON "banners_rels" USING btree ("regions_id");
  CREATE INDEX "banners_rels_cities_id_idx" ON "banners_rels" USING btree ("cities_id");
  CREATE INDEX "banners_rels_guides_id_idx" ON "banners_rels" USING btree ("guides_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_banners_fk" FOREIGN KEY ("banners_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_banners_id_idx" ON "payload_locked_documents_rels" USING btree ("banners_id");`)

  // Move each sponsor's ad into a text banner on the same pages, in the design's spot
  // ("Design default"), so the live site looks the same. The old sponsor columns stay
  // until the next migration drops them.
  await db.execute(sql`
  INSERT INTO "banners" ("name", "sponsor_id", "kind", "wordmark", "headline", "body", "button_label", "link_url", "new_tab", "show_label", "position", "active", "start_date", "end_date", "priority")
  SELECT s."name", s."id", 'text', s."wordmark", s."headline", s."body", s."cta_label", s."url", true, true, 'default', COALESCE(s."active", true), s."start_date", s."end_date", 0
  FROM "sponsors" s
  WHERE s."headline" IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM "banners" b WHERE b."sponsor_id" = s."id");

  -- Old placements → page types. "Listing pages" were the segment, state, city, month
  -- and guide pages (All events never showed the ad).
  INSERT INTO "banners_page_types" ("order", "parent_id", "value")
  SELECT row_number() OVER (PARTITION BY b."id" ORDER BY m."ord"), b."id", m."page"::"enum_banners_page_types"
  FROM "banners" b
  JOIN "sponsors_placements" sp ON sp."parent_id" = b."sponsor_id"
  JOIN (VALUES
    ('home', 'home', 1),
    ('listing', 'segment', 2),
    ('listing', 'state', 3),
    ('listing', 'city', 4),
    ('listing', 'month', 5),
    ('listing', 'guide', 6),
    ('event-sidebar', 'event', 7)
  ) AS m("placement", "page", "ord") ON m."placement" = sp."value"::text
  WHERE NOT EXISTS (SELECT 1 FROM "banners_page_types" t WHERE t."parent_id" = b."id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "banners_page_types" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "banners" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "banners_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "banners_page_types" CASCADE;
  DROP TABLE "banners" CASCADE;
  DROP TABLE "banners_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_banners_fk";
  
  DROP INDEX "payload_locked_documents_rels_banners_id_idx";
  ALTER TABLE "sponsors" ALTER COLUMN "url" SET NOT NULL;
  ALTER TABLE "sponsors" ALTER COLUMN "wordmark" SET NOT NULL;
  ALTER TABLE "sponsors" ALTER COLUMN "headline" SET NOT NULL;
  ALTER TABLE "sponsors" ALTER COLUMN "body" SET NOT NULL;
  ALTER TABLE "sponsors" ALTER COLUMN "cta_label" SET NOT NULL;
  ALTER TABLE "sponsors" ALTER COLUMN "active" SET DEFAULT true;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "banners_id";
  ALTER TABLE "site_settings" DROP COLUMN "banner_rotation";
  DROP TYPE "public"."enum_banners_page_types";
  DROP TYPE "public"."enum_banners_kind";
  DROP TYPE "public"."enum_banners_position";
  DROP TYPE "public"."enum_site_settings_banner_rotation";`)
}
