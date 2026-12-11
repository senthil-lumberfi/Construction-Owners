/**
 * Home settings → Run an event block: each card's button gets an "Action" (Link, the
 * default, so existing settings keep working; or HubSpot form) and the HubSpot form's
 * Portal ID, Form ID and region (na1 by default). No IDs are set. Canada inherits.
 */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_home_settings_run_event_list_action" AS ENUM('link', 'hubspot');
  CREATE TYPE "public"."enum_home_settings_run_event_list_hubspot_region" AS ENUM('na1', 'na2', 'na3', 'eu1', 'ap1');
  CREATE TYPE "public"."enum_home_settings_run_event_partner_action" AS ENUM('link', 'hubspot');
  CREATE TYPE "public"."enum_home_settings_run_event_partner_hubspot_region" AS ENUM('na1', 'na2', 'na3', 'eu1', 'ap1');
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_list_action" "enum_home_settings_run_event_list_action" DEFAULT 'link';
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_list_hubspot_portal_id" varchar;
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_list_hubspot_form_id" varchar;
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_list_hubspot_region" "enum_home_settings_run_event_list_hubspot_region" DEFAULT 'na1';
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_partner_action" "enum_home_settings_run_event_partner_action" DEFAULT 'link';
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_partner_hubspot_portal_id" varchar;
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_partner_hubspot_form_id" varchar;
  ALTER TABLE "home_settings_locales" ADD COLUMN "run_event_partner_hubspot_region" "enum_home_settings_run_event_partner_hubspot_region" DEFAULT 'na1';`)
  // The defaults fill every existing locale row; Canada (any non-US locale) inherits the
  // US action and region instead (null), like every other Canada field.
  await db.execute(sql`
  UPDATE "home_settings_locales" SET
    "run_event_list_action" = NULL,
    "run_event_list_hubspot_region" = NULL,
    "run_event_partner_action" = NULL,
    "run_event_partner_hubspot_region" = NULL
  WHERE "_locale" <> 'us';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_list_action";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_list_hubspot_portal_id";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_list_hubspot_form_id";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_list_hubspot_region";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_partner_action";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_partner_hubspot_portal_id";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_partner_hubspot_form_id";
  ALTER TABLE "home_settings_locales" DROP COLUMN "run_event_partner_hubspot_region";
  DROP TYPE "public"."enum_home_settings_run_event_list_action";
  DROP TYPE "public"."enum_home_settings_run_event_list_hubspot_region";
  DROP TYPE "public"."enum_home_settings_run_event_partner_action";
  DROP TYPE "public"."enum_home_settings_run_event_partner_hubspot_region";`)
}
