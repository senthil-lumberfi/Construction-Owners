import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Banner rotation, step 1 (additive, safe while the previous code is still live):
 * Weight (1–5, default 1), the wide image and the sidebar image. Any desktop image
 * becomes the wide image (same 1180 × 200 size). Step 2
 * (20261204_101815_drop_banner_targeting) drops the old targeting columns.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "banners" ADD COLUMN "wide_image_id" integer;
  ALTER TABLE "banners" ADD COLUMN "sidebar_image_id" integer;
  ALTER TABLE "banners" ADD COLUMN "weight" numeric DEFAULT 1 NOT NULL;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_wide_image_id_media_id_fk" FOREIGN KEY ("wide_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_sidebar_image_id_media_id_fk" FOREIGN KEY ("sidebar_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "banners_wide_image_idx" ON "banners" USING btree ("wide_image_id");
  CREATE INDEX "banners_sidebar_image_idx" ON "banners" USING btree ("sidebar_image_id");
  UPDATE "banners" SET "wide_image_id" = "desktop_image_id" WHERE "desktop_image_id" IS NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "banners" DROP CONSTRAINT "banners_wide_image_id_media_id_fk";
  ALTER TABLE "banners" DROP CONSTRAINT "banners_sidebar_image_id_media_id_fk";
  DROP INDEX "banners_wide_image_idx";
  DROP INDEX "banners_sidebar_image_idx";
  ALTER TABLE "banners" DROP COLUMN "wide_image_id";
  ALTER TABLE "banners" DROP COLUMN "sidebar_image_id";
  ALTER TABLE "banners" DROP COLUMN "weight";`)
}
