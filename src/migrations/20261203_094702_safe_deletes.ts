import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rsvp_cancellations" ALTER COLUMN "event_id" DROP NOT NULL;
  ALTER TABLE "events" ADD COLUMN "delete_attendee_data" boolean DEFAULT false;
  ALTER TABLE "_events_v" ADD COLUMN "version_delete_attendee_data" boolean DEFAULT false;
  ALTER TABLE "rsvp_cancellations" ADD COLUMN "event_name" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rsvp_cancellations" ALTER COLUMN "event_id" SET NOT NULL;
  ALTER TABLE "events" DROP COLUMN "delete_attendee_data";
  ALTER TABLE "_events_v" DROP COLUMN "version_delete_attendee_data";
  ALTER TABLE "rsvp_cancellations" DROP COLUMN "event_name";`)
}
