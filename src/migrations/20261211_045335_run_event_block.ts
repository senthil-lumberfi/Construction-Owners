/**
 * Home settings → Run an event block. Off on both sites (show_us / show_ca false),
 * no links. The US gets the default wording; Canada inherits it (null).
 */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_settings" ADD COLUMN "run_event_show_us" boolean DEFAULT false;
  ALTER TABLE "home_settings" ADD COLUMN "run_event_show_ca" boolean DEFAULT false;
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_heading" varchar DEFAULT 'Running a construction event?';
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_list_title" varchar DEFAULT 'List your event';
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_list_badge" varchar DEFAULT 'Free';
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_list_text" varchar DEFAULT 'Add your trade show, convention or association meeting to the 2027 calendar, so the people who run construction companies can find it.';
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_list_button_label" varchar DEFAULT 'Submit your event';
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_list_url" varchar;
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_partner_title" varchar DEFAULT 'Make Construction Owners your media partner';
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_partner_text" varchar DEFAULT 'We cover your event with news before, during and after the show, a photo gallery from the floor and an event hub on this site.';
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_partner_button_label" varchar DEFAULT 'Become a media partner';
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_partner_url" varchar;`)
  // The column defaults fill every existing locale row; Canada (any non-US locale) must
  // inherit the US wording instead (null), like every other Canada field.
  await db.execute(sql`
  UPDATE "home_settings_locales" SET
    "run_event_heading" = NULL,
    "run_event_list_title" = NULL,
    "run_event_list_badge" = NULL,
    "run_event_list_text" = NULL,
    "run_event_list_button_label" = NULL,
    "run_event_partner_title" = NULL,
    "run_event_partner_text" = NULL,
    "run_event_partner_button_label" = NULL
  WHERE "_locale" <> 'us';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_settings" DROP COLUMN "run_event_show_us";
  ALTER TABLE "home_settings" DROP COLUMN "run_event_show_ca";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_heading";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_list_title";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_list_badge";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_list_text";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_list_button_label";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_list_url";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_partner_title";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_partner_text";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_partner_button_label";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_partner_url";`)
}
