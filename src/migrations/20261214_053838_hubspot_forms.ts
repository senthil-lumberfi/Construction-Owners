/**
 * Removes the /submit-event and /media-partner pages (20261214_051326_form_pages).
 *
 * - Site settings: the "Form pages" group becomes "HubSpot forms". Its Portal ID,
 *   region and the two Form IDs are kept, renamed in place, so saved values (and
 *   Canada's inheritance, stored as null) carry over. The contact email and each
 *   page's heading and intro are dropped.
 * - The two pages leave the Page SEO routes and the header "Page" links. Any Page SEO
 *   entry or header link that used them is deleted first (they'd lead nowhere).
 */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DELETE FROM "pages" WHERE "route" IN ('/submit-event', '/media-partner');
  DELETE FROM "navigation_header_links" WHERE "page" IN ('submit-event', 'media-partner');
  ALTER TABLE "pages" ALTER COLUMN "route" SET DATA TYPE text;
  DROP TYPE "public"."enum_pages_route";
  CREATE TYPE "public"."enum_pages_route" AS ENUM('/', '/events', '/calendar', '/my-events');
  ALTER TABLE "pages" ALTER COLUMN "route" SET DATA TYPE "public"."enum_pages_route" USING "route"::"public"."enum_pages_route";
  ALTER TABLE "navigation_header_links" ALTER COLUMN "page" SET DATA TYPE text;
  DROP TYPE "public"."enum_navigation_header_links_page";
  CREATE TYPE "public"."enum_navigation_header_links_page" AS ENUM('home', 'events', 'calendar', 'my-events');
  ALTER TABLE "navigation_header_links" ALTER COLUMN "page" SET DATA TYPE "public"."enum_navigation_header_links_page" USING "page"::"public"."enum_navigation_header_links_page";
  ALTER TYPE "public"."enum_site_settings_form_pages_hubspot_region" RENAME TO "enum_site_settings_hubspot_forms_region";
  ALTER TABLE "site_settings_locales" RENAME COLUMN "form_pages_hubspot_portal_id" TO "hubspot_forms_portal_id";
  ALTER TABLE "site_settings_locales" RENAME COLUMN "form_pages_hubspot_region" TO "hubspot_forms_region";
  ALTER TABLE "site_settings_locales" RENAME COLUMN "form_pages_submit_event_form_id" TO "hubspot_forms_submit_event_form_id";
  ALTER TABLE "site_settings_locales" RENAME COLUMN "form_pages_media_partner_form_id" TO "hubspot_forms_media_partner_form_id";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_contact_email";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_submit_event_heading";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_submit_event_intro";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_media_partner_heading";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_media_partner_intro";`)
}

/** Back to the form pages schema (the dropped text returns empty; Canada inherits). */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TYPE "public"."enum_pages_route" ADD VALUE '/submit-event';
  ALTER TYPE "public"."enum_pages_route" ADD VALUE '/media-partner';
  ALTER TYPE "public"."enum_navigation_header_links_page" ADD VALUE 'submit-event';
  ALTER TYPE "public"."enum_navigation_header_links_page" ADD VALUE 'media-partner';
  ALTER TYPE "public"."enum_site_settings_hubspot_forms_region" RENAME TO "enum_site_settings_form_pages_hubspot_region";
  ALTER TABLE "site_settings_locales" RENAME COLUMN "hubspot_forms_portal_id" TO "form_pages_hubspot_portal_id";
  ALTER TABLE "site_settings_locales" RENAME COLUMN "hubspot_forms_region" TO "form_pages_hubspot_region";
  ALTER TABLE "site_settings_locales" RENAME COLUMN "hubspot_forms_submit_event_form_id" TO "form_pages_submit_event_form_id";
  ALTER TABLE "site_settings_locales" RENAME COLUMN "hubspot_forms_media_partner_form_id" TO "form_pages_media_partner_form_id";
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_contact_email" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_submit_event_heading" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_submit_event_intro" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_media_partner_heading" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_media_partner_intro" varchar;`)
}
