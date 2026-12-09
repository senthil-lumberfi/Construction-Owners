import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * The homepage banner moves into Home settings (Homepage banner: Hidden / Custom banner /
 * Site-wide banners) and the Home banners collection goes.
 *
 * 1. Stops if Home banners has any rows (it should be empty), so nothing is lost.
 * 2. Drops Home banners, its admin-lock column and the old fallback switch.
 * 3. Adds the Homepage banner columns (mode defaults to Custom banner).
 * 4. Copies the site-wide Lumber banner into the custom banner, so the homepage still
 *    shows the same Lumber card after the deploy. No Lumber banner: left empty.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$
  BEGIN
    IF EXISTS (SELECT 1 FROM "home_banners") THEN
      RAISE EXCEPTION 'home_banners is not empty: move its banners before dropping it';
    END IF;
  END $$;`)

  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_home_banners_fk";
    DROP INDEX "payload_locked_documents_rels_home_banners_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "home_banners_id";
    DROP TABLE "home_banners" CASCADE;
    DROP TYPE "public"."enum_home_banners_kind";
    ALTER TABLE "home_settings" DROP COLUMN "home_banner_fallback";`)

  await db.execute(sql`
    CREATE TYPE "public"."enum_home_settings_homepage_banner_mode" AS ENUM('hidden', 'custom', 'site');
    CREATE TYPE "public"."enum_home_settings_homepage_banner_kind" AS ENUM('image', 'text');
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_mode" "enum_home_settings_homepage_banner_mode" DEFAULT 'custom' NOT NULL;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_sponsor_id" integer;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_kind" "enum_home_settings_homepage_banner_kind" DEFAULT 'image';
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_desktop_image_id" integer;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_mobile_image_id" integer;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_alt" varchar;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_wordmark" varchar;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_headline" varchar;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_body" varchar;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_button_label" varchar;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_link_url" varchar;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_new_tab" boolean DEFAULT false;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_show_label" boolean DEFAULT true;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_start_date" timestamp(3) with time zone;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_end_date" timestamp(3) with time zone;
    ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_fallback_outside_dates" boolean DEFAULT false;
    ALTER TABLE "home_settings" ADD CONSTRAINT "home_settings_homepage_banner_sponsor_id_sponsors_id_fk" FOREIGN KEY ("homepage_banner_sponsor_id") REFERENCES "public"."sponsors"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "home_settings" ADD CONSTRAINT "home_settings_homepage_banner_desktop_image_id_media_id_fk" FOREIGN KEY ("homepage_banner_desktop_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "home_settings" ADD CONSTRAINT "home_settings_homepage_banner_mobile_image_id_media_id_fk" FOREIGN KEY ("homepage_banner_mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
    CREATE INDEX "home_settings_homepage_banner_homepage_banner_sponsor_idx" ON "home_settings" USING btree ("homepage_banner_sponsor_id");
    CREATE INDEX "home_settings_homepage_banner_homepage_banner_desktop_im_idx" ON "home_settings" USING btree ("homepage_banner_desktop_image_id");
    CREATE INDEX "home_settings_homepage_banner_homepage_banner_mobile_ima_idx" ON "home_settings" USING btree ("homepage_banner_mobile_image_id");`)

  // Localization branch: when this runs after the US / Canada migrations (the
  // localization database only), the banner wording is in banners_locales and the US
  // text is copied from there. On main's schema the copy is exactly as before.
  const mainSchema = (await db.execute(sql`
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'banners' AND column_name = 'headline'`)) as unknown as {
    rows: unknown[]
  }
  const lumber = mainSchema.rows.length
    ? sql`(SELECT * FROM "banners" WHERE "name" = 'Lumber' ORDER BY "id" LIMIT 1)`
    : sql`(SELECT b.*, l."alt", l."wordmark", l."headline", l."body", l."button_label", l."link_url"
        FROM "banners" b LEFT JOIN "banners_locales" l ON l."_parent_id" = b."id" AND l."_locale" = 'us'
        WHERE b."name" = 'Lumber' ORDER BY b."id" LIMIT 1)`
  await db.execute(sql`
    UPDATE "home_settings" SET
      "homepage_banner_mode" = 'custom',
      "homepage_banner_kind" = b."kind"::text::"enum_home_settings_homepage_banner_kind",
      "homepage_banner_sponsor_id" = b."sponsor_id",
      "homepage_banner_desktop_image_id" = b."wide_image_id",
      "homepage_banner_mobile_image_id" = b."sidebar_image_id",
      "homepage_banner_alt" = b."alt",
      "homepage_banner_wordmark" = b."wordmark",
      "homepage_banner_headline" = b."headline",
      "homepage_banner_body" = b."body",
      "homepage_banner_button_label" = b."button_label",
      "homepage_banner_link_url" = b."link_url",
      "homepage_banner_new_tab" = b."new_tab",
      "homepage_banner_show_label" = b."show_label",
      "homepage_banner_fallback_outside_dates" = false
    FROM ${lumber} AS b;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_home_banners_kind" AS ENUM('image', 'text');
  CREATE TABLE "home_banners" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"sponsor_id" integer,
  	"kind" "enum_home_banners_kind" DEFAULT 'image' NOT NULL,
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
  	"active" boolean DEFAULT true,
  	"start_date" timestamp(3) with time zone,
  	"end_date" timestamp(3) with time zone,
  	"weight" numeric DEFAULT 1 NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "home_settings" DROP CONSTRAINT "home_settings_homepage_banner_sponsor_id_sponsors_id_fk";
  
  ALTER TABLE "home_settings" DROP CONSTRAINT "home_settings_homepage_banner_desktop_image_id_media_id_fk";
  
  ALTER TABLE "home_settings" DROP CONSTRAINT "home_settings_homepage_banner_mobile_image_id_media_id_fk";
  
  DROP INDEX "home_settings_homepage_banner_homepage_banner_sponsor_idx";
  DROP INDEX "home_settings_homepage_banner_homepage_banner_desktop_im_idx";
  DROP INDEX "home_settings_homepage_banner_homepage_banner_mobile_ima_idx";
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "home_banners_id" integer;
  ALTER TABLE "home_settings" ADD COLUMN "home_banner_fallback" boolean DEFAULT true;
  ALTER TABLE "home_banners" ADD CONSTRAINT "home_banners_sponsor_id_sponsors_id_fk" FOREIGN KEY ("sponsor_id") REFERENCES "public"."sponsors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_banners" ADD CONSTRAINT "home_banners_desktop_image_id_media_id_fk" FOREIGN KEY ("desktop_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_banners" ADD CONSTRAINT "home_banners_mobile_image_id_media_id_fk" FOREIGN KEY ("mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "home_banners_sponsor_idx" ON "home_banners" USING btree ("sponsor_id");
  CREATE INDEX "home_banners_desktop_image_idx" ON "home_banners" USING btree ("desktop_image_id");
  CREATE INDEX "home_banners_mobile_image_idx" ON "home_banners" USING btree ("mobile_image_id");
  CREATE INDEX "home_banners_updated_at_idx" ON "home_banners" USING btree ("updated_at");
  CREATE INDEX "home_banners_created_at_idx" ON "home_banners" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_home_banners_fk" FOREIGN KEY ("home_banners_id") REFERENCES "public"."home_banners"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_home_banners_id_idx" ON "payload_locked_documents_rels" USING btree ("home_banners_id");
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_mode";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_sponsor_id";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_kind";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_desktop_image_id";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_mobile_image_id";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_alt";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_wordmark";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_headline";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_body";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_button_label";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_link_url";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_new_tab";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_show_label";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_start_date";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_end_date";
  ALTER TABLE "home_settings" DROP COLUMN "homepage_banner_fallback_outside_dates";
  DROP TYPE "public"."enum_home_settings_homepage_banner_mode";
  DROP TYPE "public"."enum_home_settings_homepage_banner_kind";`)
}
