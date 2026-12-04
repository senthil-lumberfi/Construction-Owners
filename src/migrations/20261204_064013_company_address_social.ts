import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN "postal_address" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "social_linkedin" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "social_x" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "social_facebook" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "social_instagram" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "social_youtube" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "postal_address";
  ALTER TABLE "site_settings" DROP COLUMN "social_linkedin";
  ALTER TABLE "site_settings" DROP COLUMN "social_x";
  ALTER TABLE "site_settings" DROP COLUMN "social_facebook";
  ALTER TABLE "site_settings" DROP COLUMN "social_instagram";
  ALTER TABLE "site_settings" DROP COLUMN "social_youtube";`)
}
