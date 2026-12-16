/**
 * Content pages (Content → Pages, collection `site-pages`): rich-text pages at /<slug>
 * and /ca/<slug> with drafts, SEO and "Available in" (first one: the privacy policy).
 * Also Navigation & footer → Privacy → "Form privacy note" (per country).
 *
 * Only new tables and one new column: no existing data changes. The note's default
 * fills the US row; the Canada row is set back to empty so Canada inherits the US
 * text, as every Canada field does until it's edited.
 *
 * Rollback drops the new tables and the column. Dropping site_pages with CASCADE
 * already removes the locked-documents foreign key, hence IF EXISTS there.
 */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_pages_available_in" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum_site_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__site_pages_v_version_available_in" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum__site_pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__site_pages_v_published_locale" AS ENUM('us', 'ca');
  CREATE TABLE "site_pages_available_in" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_site_pages_available_in",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "site_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_site_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "site_pages_locales" (
  	"title" varchar,
  	"body" jsonb,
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
  
  CREATE TABLE "_site_pages_v_version_available_in" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__site_pages_v_version_available_in",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_site_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__site_pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__site_pages_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_site_pages_v_locales" (
  	"version_title" varchar,
  	"version_body" jsonb,
  	"version_slug" varchar,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"version_meta_canonical_u_r_l" varchar,
  	"version_meta_noindex" boolean DEFAULT false,
  	"version_meta_include_in_sitemap" boolean DEFAULT true,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "site_pages_id" integer;
  ALTER TABLE "navigation_locales" ADD COLUMN "form_privacy_note" varchar DEFAULT 'We use your details to send event updates. See our [Privacy policy].';
  ALTER TABLE "site_pages_available_in" ADD CONSTRAINT "site_pages_available_in_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."site_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_pages_locales" ADD CONSTRAINT "site_pages_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_pages_locales" ADD CONSTRAINT "site_pages_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_pages_v_version_available_in" ADD CONSTRAINT "_site_pages_v_version_available_in_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_site_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_pages_v" ADD CONSTRAINT "_site_pages_v_parent_id_site_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."site_pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_pages_v_locales" ADD CONSTRAINT "_site_pages_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_pages_v_locales" ADD CONSTRAINT "_site_pages_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "site_pages_available_in_order_idx" ON "site_pages_available_in" USING btree ("order");
  CREATE INDEX "site_pages_available_in_parent_idx" ON "site_pages_available_in" USING btree ("parent_id");
  CREATE INDEX "site_pages_updated_at_idx" ON "site_pages" USING btree ("updated_at");
  CREATE INDEX "site_pages_created_at_idx" ON "site_pages" USING btree ("created_at");
  CREATE INDEX "site_pages__status_idx" ON "site_pages" USING btree ("_status");
  CREATE UNIQUE INDEX "site_pages_slug_idx" ON "site_pages_locales" USING btree ("slug","_locale");
  CREATE INDEX "site_pages_meta_meta_image_idx" ON "site_pages_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "site_pages_locales_locale_parent_id_unique" ON "site_pages_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_pages_locales_parent_id_idx" ON "site_pages_locales" USING btree ("_parent_id");
  CREATE INDEX "_site_pages_v_version_available_in_order_idx" ON "_site_pages_v_version_available_in" USING btree ("order");
  CREATE INDEX "_site_pages_v_version_available_in_parent_idx" ON "_site_pages_v_version_available_in" USING btree ("parent_id");
  CREATE INDEX "_site_pages_v_parent_idx" ON "_site_pages_v" USING btree ("parent_id");
  CREATE INDEX "_site_pages_v_version_version_updated_at_idx" ON "_site_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_site_pages_v_version_version_created_at_idx" ON "_site_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_site_pages_v_version_version__status_idx" ON "_site_pages_v" USING btree ("version__status");
  CREATE INDEX "_site_pages_v_created_at_idx" ON "_site_pages_v" USING btree ("created_at");
  CREATE INDEX "_site_pages_v_updated_at_idx" ON "_site_pages_v" USING btree ("updated_at");
  CREATE INDEX "_site_pages_v_snapshot_idx" ON "_site_pages_v" USING btree ("snapshot");
  CREATE INDEX "_site_pages_v_published_locale_idx" ON "_site_pages_v" USING btree ("published_locale");
  CREATE INDEX "_site_pages_v_latest_idx" ON "_site_pages_v" USING btree ("latest");
  CREATE INDEX "_site_pages_v_version_version_slug_idx" ON "_site_pages_v_locales" USING btree ("version_slug","_locale");
  CREATE INDEX "_site_pages_v_version_meta_version_meta_image_idx" ON "_site_pages_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_site_pages_v_locales_locale_parent_id_unique" ON "_site_pages_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_site_pages_v_locales_parent_id_idx" ON "_site_pages_v_locales" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_site_pages_fk" FOREIGN KEY ("site_pages_id") REFERENCES "public"."site_pages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_site_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("site_pages_id");`)
  // Canada inherits the US note until it's edited (the column default filled every row).
  await db.execute(sql`
    UPDATE "navigation_locales" SET "form_privacy_note" = NULL WHERE "_locale" <> 'us';
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_pages_available_in" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_pages_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_pages_v_version_available_in" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_pages_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_pages_v_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "site_pages_available_in" CASCADE;
  DROP TABLE "site_pages" CASCADE;
  DROP TABLE "site_pages_locales" CASCADE;
  DROP TABLE "_site_pages_v_version_available_in" CASCADE;
  DROP TABLE "_site_pages_v" CASCADE;
  DROP TABLE "_site_pages_v_locales" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_site_pages_fk";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_site_pages_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "site_pages_id";
  ALTER TABLE "navigation_locales" DROP COLUMN "form_privacy_note";
  DROP TYPE "public"."enum_site_pages_available_in";
  DROP TYPE "public"."enum_site_pages_status";
  DROP TYPE "public"."enum__site_pages_v_version_available_in";
  DROP TYPE "public"."enum__site_pages_v_version_status";
  DROP TYPE "public"."enum__site_pages_v_published_locale";`)
}
