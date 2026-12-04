import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "sponsors_placements" CASCADE;
  ALTER TABLE "sponsors" DROP COLUMN "wordmark";
  ALTER TABLE "sponsors" DROP COLUMN "headline";
  ALTER TABLE "sponsors" DROP COLUMN "body";
  ALTER TABLE "sponsors" DROP COLUMN "cta_label";
  ALTER TABLE "sponsors" DROP COLUMN "start_date";
  ALTER TABLE "sponsors" DROP COLUMN "end_date";
  ALTER TABLE "sponsors" DROP COLUMN "active";
  DROP TYPE "public"."enum_sponsors_placements";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_sponsors_placements" AS ENUM('home', 'listing', 'event-sidebar');
  CREATE TABLE "sponsors_placements" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_sponsors_placements",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "sponsors" ADD COLUMN "wordmark" varchar;
  ALTER TABLE "sponsors" ADD COLUMN "headline" varchar;
  ALTER TABLE "sponsors" ADD COLUMN "body" varchar;
  ALTER TABLE "sponsors" ADD COLUMN "cta_label" varchar;
  ALTER TABLE "sponsors" ADD COLUMN "start_date" timestamp(3) with time zone;
  ALTER TABLE "sponsors" ADD COLUMN "end_date" timestamp(3) with time zone;
  ALTER TABLE "sponsors" ADD COLUMN "active" boolean;
  ALTER TABLE "sponsors_placements" ADD CONSTRAINT "sponsors_placements_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."sponsors"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "sponsors_placements_order_idx" ON "sponsors_placements" USING btree ("order");
  CREATE INDEX "sponsors_placements_parent_idx" ON "sponsors_placements" USING btree ("parent_id");`)
}
