import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Home banners (Homepage → Home banners): the homepage's own ads, plus the Home settings
 * switch that lets its spot fall back to a site-wide banner (on by default). Additive
 * only: safe while the previous code is still live.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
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
  CREATE INDEX "payload_locked_documents_rels_home_banners_id_idx" ON "payload_locked_documents_rels" USING btree ("home_banners_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_home_banners_fk";
  DROP INDEX "payload_locked_documents_rels_home_banners_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "home_banners_id";
  DROP TABLE "home_banners" CASCADE;
  ALTER TABLE "home_settings" DROP COLUMN "home_banner_fallback";
  DROP TYPE "public"."enum_home_banners_kind";`)
}
