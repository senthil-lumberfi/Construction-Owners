/**
 * Site settings → Form pages (/submit-event and /media-partner): HubSpot Portal ID,
 * region, contact email, and each page’s Form ID, heading and intro, prefilled with the
 * client’s forms. The two pages join Page SEO routes and the header “Page” links.
 * Canada inherits every field from the US.
 */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_settings_form_pages_hubspot_region" AS ENUM('na1', 'na2', 'na3', 'eu1', 'ap1');
  ALTER TYPE "public"."enum_pages_route" ADD VALUE '/submit-event';
  ALTER TYPE "public"."enum_pages_route" ADD VALUE '/media-partner';
  ALTER TYPE "public"."enum_navigation_header_links_page" ADD VALUE 'submit-event';
  ALTER TYPE "public"."enum_navigation_header_links_page" ADD VALUE 'media-partner';
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_hubspot_portal_id" varchar DEFAULT '24336868';
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_hubspot_region" "enum_site_settings_form_pages_hubspot_region" DEFAULT 'na1';
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_contact_email" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_submit_event_form_id" varchar DEFAULT '7b75fbd4-3e29-40b5-a89a-c5fc194d9c7b';
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_submit_event_heading" varchar DEFAULT 'Submit your event';
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_submit_event_intro" varchar DEFAULT 'Add your trade show, convention or association meeting to the 2027 calendar, so the people who run construction companies can find it. Listing is free. Tell us about the event below and we’ll be in touch.';
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_media_partner_form_id" varchar DEFAULT 'f2a9da48-af17-4ce5-b5d7-58f7c7ad209e';
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_media_partner_heading" varchar DEFAULT 'Become a media partner';
  ALTER TABLE "site_settings_locales" ADD COLUMN "form_pages_media_partner_intro" varchar DEFAULT 'Make Construction Owners your media partner: we cover your event with news before, during and after the show, a photo gallery from the floor and an event hub on this site. Tell us about your event below.';`)
  // The defaults fill every existing locale row; Canada (any non-US locale) inherits the
  // US values instead (null), like every other Canada field.
  await db.execute(sql`
  UPDATE "site_settings_locales" SET
    "form_pages_hubspot_portal_id" = NULL,
    "form_pages_hubspot_region" = NULL,
    "form_pages_submit_event_form_id" = NULL,
    "form_pages_submit_event_heading" = NULL,
    "form_pages_submit_event_intro" = NULL,
    "form_pages_media_partner_form_id" = NULL,
    "form_pages_media_partner_heading" = NULL,
    "form_pages_media_partner_intro" = NULL
  WHERE "_locale" <> 'us';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" ALTER COLUMN "route" SET DATA TYPE text;
  DROP TYPE "public"."enum_pages_route";
  CREATE TYPE "public"."enum_pages_route" AS ENUM('/', '/events', '/calendar', '/my-events');
  ALTER TABLE "pages" ALTER COLUMN "route" SET DATA TYPE "public"."enum_pages_route" USING "route"::"public"."enum_pages_route";
  ALTER TABLE "navigation_header_links" ALTER COLUMN "page" SET DATA TYPE text;
  DROP TYPE "public"."enum_navigation_header_links_page";
  CREATE TYPE "public"."enum_navigation_header_links_page" AS ENUM('home', 'events', 'calendar', 'my-events');
  ALTER TABLE "navigation_header_links" ALTER COLUMN "page" SET DATA TYPE "public"."enum_navigation_header_links_page" USING "page"::"public"."enum_navigation_header_links_page";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_hubspot_portal_id";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_hubspot_region";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_contact_email";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_submit_event_form_id";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_submit_event_heading";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_submit_event_intro";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_media_partner_form_id";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_media_partner_heading";
  ALTER TABLE "site_settings_locales" DROP COLUMN "form_pages_media_partner_intro";
  DROP TYPE "public"."enum_site_settings_form_pages_hubspot_region";`)
}
