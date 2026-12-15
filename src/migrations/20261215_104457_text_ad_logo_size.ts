/**
 * Text ads with a logo image get a "Logo size" choice (Small / Medium / Large, default
 * Medium) in Banners and Home settings → Homepage banner. Existing logos show at Medium.
 *
 * The homepage banner is per country: the column default written into every existing
 * row is cleared on the non-US rows, so Canada keeps inheriting the US choice.
 */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_banners_logo_size" AS ENUM('small', 'medium', 'large');
  CREATE TYPE "public"."enum_home_settings_homepage_banner_logo_size" AS ENUM('small', 'medium', 'large');
  ALTER TABLE "banners" ADD COLUMN "logo_size" "enum_banners_logo_size" DEFAULT 'medium';
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_logo_size" "enum_home_settings_homepage_banner_logo_size" DEFAULT 'medium';
  UPDATE "home_settings_locales" SET "homepage_banner_logo_size" = NULL WHERE "_locale" <> 'us';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "banners" DROP COLUMN "logo_size";
  ALTER TABLE "home_settings_locales" DROP COLUMN "homepage_banner_logo_size";
  DROP TYPE "public"."enum_banners_logo_size";
  DROP TYPE "public"."enum_home_settings_homepage_banner_logo_size";`)
}
