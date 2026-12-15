/**
 * Text ads: "Logo size" gets a fourth choice, Image size (the logo image's own pixel
 * size, narrowed only to fit the card), in Banners and Home settings → Homepage banner.
 * Only adds the value; nothing is changed for existing banners.
 *
 * Down: banners set to Image size go back to Large before the value is removed.
 */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_banners_logo_size" ADD VALUE 'original';
  ALTER TYPE "public"."enum_home_settings_homepage_banner_logo_size" ADD VALUE 'original';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "banners" ALTER COLUMN "logo_size" SET DATA TYPE text;
  ALTER TABLE "banners" ALTER COLUMN "logo_size" SET DEFAULT 'medium'::text;
  UPDATE "banners" SET "logo_size" = 'large' WHERE "logo_size" = 'original';
  DROP TYPE "public"."enum_banners_logo_size";
  CREATE TYPE "public"."enum_banners_logo_size" AS ENUM('small', 'medium', 'large');
  ALTER TABLE "banners" ALTER COLUMN "logo_size" SET DEFAULT 'medium'::"public"."enum_banners_logo_size";
  ALTER TABLE "banners" ALTER COLUMN "logo_size" SET DATA TYPE "public"."enum_banners_logo_size" USING "logo_size"::"public"."enum_banners_logo_size";
  ALTER TABLE "home_settings_locales" ALTER COLUMN "homepage_banner_logo_size" SET DATA TYPE text;
  ALTER TABLE "home_settings_locales" ALTER COLUMN "homepage_banner_logo_size" SET DEFAULT 'medium'::text;
  UPDATE "home_settings_locales" SET "homepage_banner_logo_size" = 'large' WHERE "homepage_banner_logo_size" = 'original';
  DROP TYPE "public"."enum_home_settings_homepage_banner_logo_size";
  CREATE TYPE "public"."enum_home_settings_homepage_banner_logo_size" AS ENUM('small', 'medium', 'large');
  ALTER TABLE "home_settings_locales" ALTER COLUMN "homepage_banner_logo_size" SET DEFAULT 'medium'::"public"."enum_home_settings_homepage_banner_logo_size";
  ALTER TABLE "home_settings_locales" ALTER COLUMN "homepage_banner_logo_size" SET DATA TYPE "public"."enum_home_settings_homepage_banner_logo_size" USING "homepage_banner_logo_size"::"public"."enum_home_settings_homepage_banner_logo_size";`)
}
