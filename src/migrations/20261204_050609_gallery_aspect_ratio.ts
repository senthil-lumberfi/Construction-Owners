import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_settings_gallery_aspect_ratio" AS ENUM('3:2', '4:3', '16:9', '1:1');
  ALTER TABLE "site_settings" ADD COLUMN "gallery_aspect_ratio" "enum_site_settings_gallery_aspect_ratio" DEFAULT '3:2' NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "gallery_aspect_ratio";
  DROP TYPE "public"."enum_site_settings_gallery_aspect_ratio";`)
}
