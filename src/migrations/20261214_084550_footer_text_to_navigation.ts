/**
 * Footer heading, Footer subheading and Footer disclaimer move from Site settings
 * (SEO defaults) to Navigation & footer, with their saved values per country:
 *
 * - Each country's values are copied as they are. A country with no values of its own
 *   (Canada, while it inherits the US text) gets nothing, so it keeps inheriting.
 * - A Navigation row is added for a country that has footer text but no Navigation row
 *   yet. Its other fields are left empty (not their defaults), so the rest of
 *   Navigation & footer keeps inheriting the US settings there.
 * - Footer disclaimer becomes optional (empty hides the line); it was already a
 *   nullable column, so only the admin changes.
 *
 * Down copies the values back to the Site settings rows that exist, then drops the
 * Navigation columns.
 */
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "navigation_locales" ADD COLUMN "footer_heading" varchar;
  ALTER TABLE "navigation_locales" ADD COLUMN "footer_subheading" varchar;
  ALTER TABLE "navigation_locales" ADD COLUMN "footer_disclaimer" varchar;
  INSERT INTO "navigation" ("updated_at", "created_at")
    SELECT now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM "navigation")
      AND EXISTS (
        SELECT 1 FROM "site_settings_locales"
        WHERE "footer_heading" IS NOT NULL OR "footer_subheading" IS NOT NULL OR "footer_disclaimer" IS NOT NULL);
  INSERT INTO "navigation_locales" (
    "_locale", "_parent_id", "footer_heading", "footer_subheading", "footer_disclaimer",
    "auto_columns_guides_show", "auto_columns_guides_sort",
    "auto_columns_segments_show", "auto_columns_segments_sort",
    "auto_columns_states_show", "auto_columns_states_sort",
    "auto_columns_cities_show", "auto_columns_cities_sort")
  SELECT s."_locale", n."id", s."footer_heading", s."footer_subheading", s."footer_disclaimer",
    NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL
  FROM "site_settings_locales" AS s
  CROSS JOIN (SELECT "id" FROM "navigation" ORDER BY "id" LIMIT 1) AS n
  WHERE s."footer_heading" IS NOT NULL OR s."footer_subheading" IS NOT NULL OR s."footer_disclaimer" IS NOT NULL
  ON CONFLICT ("_locale", "_parent_id") DO UPDATE SET
    "footer_heading" = EXCLUDED."footer_heading",
    "footer_subheading" = EXCLUDED."footer_subheading",
    "footer_disclaimer" = EXCLUDED."footer_disclaimer";
  ALTER TABLE "site_settings_locales" DROP COLUMN "footer_heading";
  ALTER TABLE "site_settings_locales" DROP COLUMN "footer_subheading";
  ALTER TABLE "site_settings_locales" DROP COLUMN "footer_disclaimer";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "site_settings_locales" ADD COLUMN "footer_heading" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "footer_subheading" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "footer_disclaimer" varchar;
  UPDATE "site_settings_locales" AS s SET
    "footer_heading" = l."footer_heading",
    "footer_subheading" = l."footer_subheading",
    "footer_disclaimer" = l."footer_disclaimer"
  FROM "navigation_locales" AS l
  WHERE l."_locale" = s."_locale"
    AND l."_parent_id" = (SELECT "id" FROM "navigation" ORDER BY "id" LIMIT 1);
  ALTER TABLE "navigation_locales" DROP COLUMN "footer_heading";
  ALTER TABLE "navigation_locales" DROP COLUMN "footer_subheading";
  ALTER TABLE "navigation_locales" DROP COLUMN "footer_disclaimer";`)
}
