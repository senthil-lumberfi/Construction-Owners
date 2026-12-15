/**
 * Text ads can show a logo image instead of the logo text (Banners and Home settings →
 * Homepage banner): a "Brand" choice (Logo text / Logo image, default Logo text) and a
 * "Logo image" upload. Existing banners keep showing their logo text.
 *
 * The homepage banner is per country: the new Brand column's default is written into
 * every existing row, so it's cleared again on the non-US rows, and Canada keeps
 * inheriting the US choice like its other banner fields.
 */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_banners_brand" AS ENUM('wordmark', 'logo');
  CREATE TYPE "public"."enum_home_settings_homepage_banner_brand" AS ENUM('wordmark', 'logo');
  ALTER TABLE "banners" ADD COLUMN "brand" "enum_banners_brand" DEFAULT 'wordmark';
  ALTER TABLE "banners" ADD COLUMN "logo_id" integer;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_brand" "enum_home_settings_homepage_banner_brand" DEFAULT 'wordmark';
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_logo_id" integer;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_settings_locales" ADD CONSTRAINT "home_settings_locales_homepage_banner_logo_id_media_id_fk" FOREIGN KEY ("homepage_banner_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "banners_logo_idx" ON "banners" USING btree ("logo_id");
  CREATE INDEX "home_settings_homepage_banner_homepage_banner_logo_idx" ON "home_settings_locales" USING btree ("homepage_banner_logo_id","_locale");
  UPDATE "home_settings_locales" SET "homepage_banner_brand" = NULL WHERE "_locale" <> 'us';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "banners" DROP CONSTRAINT "banners_logo_id_media_id_fk";
  
  ALTER TABLE "home_settings_locales" DROP CONSTRAINT "home_settings_locales_homepage_banner_logo_id_media_id_fk";
  
  DROP INDEX "banners_logo_idx";
  DROP INDEX "home_settings_homepage_banner_homepage_banner_logo_idx";
  ALTER TABLE "banners" DROP COLUMN "brand";
  ALTER TABLE "banners" DROP COLUMN "logo_id";
  ALTER TABLE "home_settings_locales" DROP COLUMN "homepage_banner_brand";
  ALTER TABLE "home_settings_locales" DROP COLUMN "homepage_banner_logo_id";
  DROP TYPE "public"."enum_banners_brand";
  DROP TYPE "public"."enum_home_settings_homepage_banner_brand";`)
}
