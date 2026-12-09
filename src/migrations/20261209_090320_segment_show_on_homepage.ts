import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Segments get "Show on homepage" (the homepage segment tiles). The segments in use when
 * this runs (the original nine) start ticked; unused ones and every new segment start unticked.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "segments" ADD COLUMN "show_on_homepage" boolean DEFAULT false;`)
  await db.execute(sql`
   UPDATE "segments" SET "show_on_homepage" = true
   WHERE "id" IN (SELECT "segments_id" FROM "events_rels" WHERE "path" = 'segments');`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "segments" DROP COLUMN "show_on_homepage";`)
}
