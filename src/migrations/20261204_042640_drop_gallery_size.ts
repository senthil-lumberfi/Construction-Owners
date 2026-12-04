import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/** Drops the old gallery tile size (replaced by Highlight in the previous migration). */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "events_gallery" DROP COLUMN "size";
  ALTER TABLE "_events_v_version_gallery" DROP COLUMN "size";
  DROP TYPE "public"."enum_events_gallery_size";
  DROP TYPE "public"."enum__events_v_version_gallery_size";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_events_gallery_size" AS ENUM('normal', 'wide', 'tall');
  CREATE TYPE "public"."enum__events_v_version_gallery_size" AS ENUM('normal', 'wide', 'tall');
  ALTER TABLE "events_gallery" ADD COLUMN "size" "enum_events_gallery_size" DEFAULT 'normal';
  ALTER TABLE "_events_v_version_gallery" ADD COLUMN "size" "enum__events_v_version_gallery_size" DEFAULT 'normal';`)
  await db.execute(sql`
    UPDATE "events_gallery" SET "size" = 'wide' WHERE "highlight";
    UPDATE "_events_v_version_gallery" SET "size" = 'wide' WHERE "highlight";
  `)
}
