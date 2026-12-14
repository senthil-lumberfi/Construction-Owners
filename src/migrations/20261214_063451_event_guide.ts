/**
 * Events → Event guide replaces the automatic planning guide PDF:
 *
 * - Each event gets an "Event guide" group, per country: Guide file (PDF in the media
 *   library), Guide link and Button label. Canada inherits the US values (null).
 * - An event's existing "Planning guide PDF" (guide_pdf_id) moves into the Guide file,
 *   on the US row (Canada inherits it), or on the event's own rows when it has no US
 *   row (Canada-only events); drafts and versions too. Then the old column goes.
 * - Site settings → Planning guide (kicker, "Before you go", partner note), used only
 *   by the automatic PDF, is removed.
 */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_planning_guide_before_you_go" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "site_settings_planning_guide_before_you_go" CASCADE;
  ALTER TABLE "events" DROP CONSTRAINT "events_guide_pdf_id_media_id_fk";
  
  ALTER TABLE "_events_v" DROP CONSTRAINT "_events_v_version_guide_pdf_id_media_id_fk";
  
  DROP INDEX "events_guide_pdf_idx";
  DROP INDEX "_events_v_version_version_guide_pdf_idx";
  ALTER TABLE "events_locales" ADD COLUMN "event_guide_file_id" integer;
  ALTER TABLE "events_locales" ADD COLUMN "event_guide_url" varchar;
  ALTER TABLE "events_locales" ADD COLUMN "event_guide_button_label" varchar;
  ALTER TABLE "_events_v_locales" ADD COLUMN "version_event_guide_file_id" integer;
  ALTER TABLE "_events_v_locales" ADD COLUMN "version_event_guide_url" varchar;
  ALTER TABLE "_events_v_locales" ADD COLUMN "version_event_guide_button_label" varchar;
  ALTER TABLE "events_locales" ADD CONSTRAINT "events_locales_event_guide_file_id_media_id_fk" FOREIGN KEY ("event_guide_file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v_locales" ADD CONSTRAINT "_events_v_locales_version_event_guide_file_id_media_id_fk" FOREIGN KEY ("version_event_guide_file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "events_event_guide_event_guide_file_idx" ON "events_locales" USING btree ("event_guide_file_id","_locale");
  CREATE INDEX "_events_v_version_event_guide_version_event_guide_file_idx" ON "_events_v_locales" USING btree ("version_event_guide_file_id","_locale");
  UPDATE "events_locales" AS l SET "event_guide_file_id" = e."guide_pdf_id"
    FROM "events" AS e
    WHERE l."_parent_id" = e."id" AND e."guide_pdf_id" IS NOT NULL
      AND (l."_locale" = 'us' OR NOT EXISTS (
        SELECT 1 FROM "events_locales" AS u WHERE u."_parent_id" = e."id" AND u."_locale" = 'us'));
  UPDATE "_events_v_locales" AS l SET "version_event_guide_file_id" = v."version_guide_pdf_id"
    FROM "_events_v" AS v
    WHERE l."_parent_id" = v."id" AND v."version_guide_pdf_id" IS NOT NULL
      AND (l."_locale" = 'us' OR NOT EXISTS (
        SELECT 1 FROM "_events_v_locales" AS u WHERE u."_parent_id" = v."id" AND u."_locale" = 'us'));
  ALTER TABLE "events" DROP COLUMN "guide_pdf_id";
  ALTER TABLE "_events_v" DROP COLUMN "version_guide_pdf_id";
  ALTER TABLE "site_settings_locales" DROP COLUMN "planning_guide_kicker";
  ALTER TABLE "site_settings_locales" DROP COLUMN "planning_guide_partner_note";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "site_settings_planning_guide_before_you_go" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  ALTER TABLE "events_locales" DROP CONSTRAINT "events_locales_event_guide_file_id_media_id_fk";
  
  ALTER TABLE "_events_v_locales" DROP CONSTRAINT "_events_v_locales_version_event_guide_file_id_media_id_fk";
  
  DROP INDEX "events_event_guide_event_guide_file_idx";
  DROP INDEX "_events_v_version_event_guide_version_event_guide_file_idx";
  ALTER TABLE "events" ADD COLUMN "guide_pdf_id" integer;
  ALTER TABLE "_events_v" ADD COLUMN "version_guide_pdf_id" integer;
  ALTER TABLE "site_settings_locales" ADD COLUMN "planning_guide_kicker" varchar DEFAULT 'Construction Owners · 2027 event planning guide';
  ALTER TABLE "site_settings_locales" ADD COLUMN "planning_guide_partner_note" varchar DEFAULT 'Construction Owners is the official media partner. Find news, interviews and photos on the event page.';
  ALTER TABLE "site_settings_planning_guide_before_you_go" ADD CONSTRAINT "site_settings_planning_guide_before_you_go_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "site_settings_planning_guide_before_you_go_order_idx" ON "site_settings_planning_guide_before_you_go" USING btree ("_order");
  CREATE INDEX "site_settings_planning_guide_before_you_go_parent_id_idx" ON "site_settings_planning_guide_before_you_go" USING btree ("_parent_id");
  CREATE INDEX "site_settings_planning_guide_before_you_go_locale_idx" ON "site_settings_planning_guide_before_you_go" USING btree ("_locale");
  ALTER TABLE "events" ADD CONSTRAINT "events_guide_pdf_id_media_id_fk" FOREIGN KEY ("guide_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_guide_pdf_id_media_id_fk" FOREIGN KEY ("version_guide_pdf_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "events_guide_pdf_idx" ON "events" USING btree ("guide_pdf_id");
  CREATE INDEX "_events_v_version_version_guide_pdf_idx" ON "_events_v" USING btree ("version_guide_pdf_id");
  UPDATE "events" AS e SET "guide_pdf_id" = l."event_guide_file_id"
    FROM "events_locales" AS l
    WHERE l."_parent_id" = e."id" AND l."event_guide_file_id" IS NOT NULL AND l."_locale" = 'us';
  UPDATE "events" AS e SET "guide_pdf_id" = l."event_guide_file_id"
    FROM "events_locales" AS l
    WHERE l."_parent_id" = e."id" AND l."event_guide_file_id" IS NOT NULL AND e."guide_pdf_id" IS NULL;
  UPDATE "_events_v" AS v SET "version_guide_pdf_id" = l."version_event_guide_file_id"
    FROM "_events_v_locales" AS l
    WHERE l."_parent_id" = v."id" AND l."version_event_guide_file_id" IS NOT NULL AND l."_locale" = 'us';
  ALTER TABLE "events_locales" DROP COLUMN "event_guide_file_id";
  ALTER TABLE "events_locales" DROP COLUMN "event_guide_url";
  ALTER TABLE "events_locales" DROP COLUMN "event_guide_button_label";
  ALTER TABLE "_events_v_locales" DROP COLUMN "version_event_guide_file_id";
  ALTER TABLE "_events_v_locales" DROP COLUMN "version_event_guide_url";
  ALTER TABLE "_events_v_locales" DROP COLUMN "version_event_guide_button_label";`)
}
