import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_rsvp_cancellations_reason" AS ENUM('not-attending', 'dates', 'travel', 'mistake', 'prefer-not', 'other');
  CREATE TABLE "rsvp_cancellations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"visitor_id" integer NOT NULL,
  	"event_id" integer NOT NULL,
  	"reason" "enum_rsvp_cancellations_reason" NOT NULL,
  	"cancelled_at" timestamp(3) with time zone NOT NULL,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "rsvp_cancellations_id" integer;
  ALTER TABLE "rsvp_cancellations" ADD CONSTRAINT "rsvp_cancellations_visitor_id_visitors_id_fk" FOREIGN KEY ("visitor_id") REFERENCES "public"."visitors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rsvp_cancellations" ADD CONSTRAINT "rsvp_cancellations_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "rsvp_cancellations_visitor_idx" ON "rsvp_cancellations" USING btree ("visitor_id");
  CREATE INDEX "rsvp_cancellations_event_idx" ON "rsvp_cancellations" USING btree ("event_id");
  CREATE INDEX "rsvp_cancellations_updated_at_idx" ON "rsvp_cancellations" USING btree ("updated_at");
  CREATE INDEX "rsvp_cancellations_created_at_idx" ON "rsvp_cancellations" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_rsvp_cancellations_fk" FOREIGN KEY ("rsvp_cancellations_id") REFERENCES "public"."rsvp_cancellations"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_rsvp_cancellations_id_idx" ON "payload_locked_documents_rels" USING btree ("rsvp_cancellations_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rsvp_cancellations" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "rsvp_cancellations" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_rsvp_cancellations_fk";
  
  DROP INDEX "payload_locked_documents_rels_rsvp_cancellations_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "rsvp_cancellations_id";
  DROP TYPE "public"."enum_rsvp_cancellations_reason";`)
}
