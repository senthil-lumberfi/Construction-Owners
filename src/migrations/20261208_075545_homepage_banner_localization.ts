/**
 * The homepage banner (Home settings → Homepage banner, main's
 * 20261208_065354_homepage_banner_in_home_settings) becomes per country, field by
 * field: its columns move from `home_settings` to `home_settings_locales`.
 *
 * - The current values become the US values (the US homepage looks the same).
 * - Canada starts with every field empty, so it inherits the US banner and setting
 *   (and later US edits) until an editor changes a field in the Canada locale. The
 *   new columns keep Payload's defaults, which Postgres writes into existing rows, so
 *   the Canada row is cleared explicitly.
 *
 * Hand-edited from `payload migrate:create` (generated against the localization
 * snapshot, so the JSON snapshot next to this file is the full schema). The enum types
 * come from main's migration and are reused. `down` copies the US values back.
 * Payload runs each migration in one transaction, so a failed step changes nothing.
 */
import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

type DB = MigrateUpArgs['db']

const COLUMNS = [
  'mode',
  'sponsor_id',
  'kind',
  'desktop_image_id',
  'mobile_image_id',
  'alt',
  'wordmark',
  'headline',
  'body',
  'button_label',
  'link_url',
  'new_tab',
  'show_label',
  'start_date',
  'end_date',
  'fallback_outside_dates',
].map((c) => `homepage_banner_${c}`)

async function count(db: DB, query: string): Promise<number> {
  const res = (await db.execute(sql.raw(query))) as unknown as { rows: { n: string | number }[] }
  return Number(res.rows[0]?.n ?? 0)
}

/** Rows whose homepage banner differs between two column sets (one per side). */
const differing = (left: string, right: string) =>
  COLUMNS.map((c) => `${left}."${c}" IS DISTINCT FROM ${right}."${c}"`).join(' OR ')

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // The index names stay the same (they're derived from the field path): free them.
  await db.execute(sql`
  ALTER TABLE "home_settings" DROP CONSTRAINT "home_settings_homepage_banner_sponsor_id_sponsors_id_fk";
  ALTER TABLE "home_settings" DROP CONSTRAINT "home_settings_homepage_banner_desktop_image_id_media_id_fk";
  ALTER TABLE "home_settings" DROP CONSTRAINT "home_settings_homepage_banner_mobile_image_id_media_id_fk";
  DROP INDEX "home_settings_homepage_banner_homepage_banner_sponsor_idx";
  DROP INDEX "home_settings_homepage_banner_homepage_banner_desktop_im_idx";
  DROP INDEX "home_settings_homepage_banner_homepage_banner_mobile_ima_idx";`)

  await db.execute(sql`
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_mode" "enum_home_settings_homepage_banner_mode" DEFAULT 'custom';
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_sponsor_id" integer;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_kind" "enum_home_settings_homepage_banner_kind" DEFAULT 'image';
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_desktop_image_id" integer;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_mobile_image_id" integer;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_alt" varchar;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_wordmark" varchar;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_headline" varchar;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_body" varchar;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_button_label" varchar;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_link_url" varchar;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_new_tab" boolean DEFAULT false;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_show_label" boolean DEFAULT true;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_start_date" timestamp(3) with time zone;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_end_date" timestamp(3) with time zone;
  ALTER TABLE "home_settings_locales" ADD COLUMN "homepage_banner_fallback_outside_dates" boolean DEFAULT false;
  ALTER TABLE "home_settings_locales" ADD CONSTRAINT "home_settings_locales_homepage_banner_sponsor_id_sponsors_id_fk" FOREIGN KEY ("homepage_banner_sponsor_id") REFERENCES "public"."sponsors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_settings_locales" ADD CONSTRAINT "home_settings_locales_homepage_banner_desktop_image_f8f7ef4c_fk" FOREIGN KEY ("homepage_banner_desktop_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_settings_locales" ADD CONSTRAINT "home_settings_locales_homepage_banner_mobile_image__d92a46f8_fk" FOREIGN KEY ("homepage_banner_mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "home_settings_homepage_banner_homepage_banner_sponsor_idx" ON "home_settings_locales" USING btree ("homepage_banner_sponsor_id","_locale");
  CREATE INDEX "home_settings_homepage_banner_homepage_banner_desktop_im_idx" ON "home_settings_locales" USING btree ("homepage_banner_desktop_image_id","_locale");
  CREATE INDEX "home_settings_homepage_banner_homepage_banner_mobile_ima_idx" ON "home_settings_locales" USING btree ("homepage_banner_mobile_image_id","_locale");`)

  // The current values become the US values (a US row is added if there is none).
  await db.execute(sql`
  INSERT INTO "home_settings_locales" ("_locale", "_parent_id")
  SELECT 'us', h."id" FROM "home_settings" h
  WHERE NOT EXISTS (
    SELECT 1 FROM "home_settings_locales" l WHERE l."_parent_id" = h."id" AND l."_locale" = 'us'
  );`)
  const set = COLUMNS.map((c) => `"${c}" = h."${c}"`).join(', ')
  await db.execute(
    sql.raw(`UPDATE "home_settings_locales" l SET ${set}
      FROM "home_settings" h WHERE l."_parent_id" = h."id" AND l."_locale" = 'us'`),
  )
  // Every other locale inherits: empty, not the column defaults.
  await db.execute(
    sql.raw(`UPDATE "home_settings_locales" SET ${COLUMNS.map((c) => `"${c}" = NULL`).join(', ')}
      WHERE "_locale" <> 'us'`),
  )

  const lost = await count(
    db,
    `SELECT count(*) AS n FROM "home_settings" h
     LEFT JOIN "home_settings_locales" l ON l."_parent_id" = h."id" AND l."_locale" = 'us'
     WHERE l."id" IS NULL OR ${differing('l', 'h')}`,
  )
  if (lost) throw new Error(`Homepage banner: ${lost} row(s) not copied to the US locale`)

  await db.execute(
    sql.raw(COLUMNS.map((c) => `ALTER TABLE "home_settings" DROP COLUMN "${c}";`).join('\n')),
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "home_settings_locales" DROP CONSTRAINT "home_settings_locales_homepage_banner_sponsor_id_sponsors_id_fk";
  ALTER TABLE "home_settings_locales" DROP CONSTRAINT "home_settings_locales_homepage_banner_desktop_image_f8f7ef4c_fk";
  ALTER TABLE "home_settings_locales" DROP CONSTRAINT "home_settings_locales_homepage_banner_mobile_image__d92a46f8_fk";
  DROP INDEX "home_settings_homepage_banner_homepage_banner_sponsor_idx";
  DROP INDEX "home_settings_homepage_banner_homepage_banner_desktop_im_idx";
  DROP INDEX "home_settings_homepage_banner_homepage_banner_mobile_ima_idx";
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_mode" "enum_home_settings_homepage_banner_mode" DEFAULT 'custom' NOT NULL;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_sponsor_id" integer;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_kind" "enum_home_settings_homepage_banner_kind" DEFAULT 'image';
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_desktop_image_id" integer;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_mobile_image_id" integer;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_alt" varchar;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_wordmark" varchar;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_headline" varchar;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_body" varchar;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_button_label" varchar;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_link_url" varchar;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_new_tab" boolean DEFAULT false;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_show_label" boolean DEFAULT true;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_start_date" timestamp(3) with time zone;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_end_date" timestamp(3) with time zone;
  ALTER TABLE "home_settings" ADD COLUMN "homepage_banner_fallback_outside_dates" boolean DEFAULT false;
  ALTER TABLE "home_settings" ADD CONSTRAINT "home_settings_homepage_banner_sponsor_id_sponsors_id_fk" FOREIGN KEY ("homepage_banner_sponsor_id") REFERENCES "public"."sponsors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_settings" ADD CONSTRAINT "home_settings_homepage_banner_desktop_image_id_media_id_fk" FOREIGN KEY ("homepage_banner_desktop_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_settings" ADD CONSTRAINT "home_settings_homepage_banner_mobile_image_id_media_id_fk" FOREIGN KEY ("homepage_banner_mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "home_settings_homepage_banner_homepage_banner_sponsor_idx" ON "home_settings" USING btree ("homepage_banner_sponsor_id");
  CREATE INDEX "home_settings_homepage_banner_homepage_banner_desktop_im_idx" ON "home_settings" USING btree ("homepage_banner_desktop_image_id");
  CREATE INDEX "home_settings_homepage_banner_homepage_banner_mobile_ima_idx" ON "home_settings" USING btree ("homepage_banner_mobile_image_id");`)

  // The US values come back; Canada's own banner is discarded.
  const set = COLUMNS.map((c) =>
    c === 'homepage_banner_mode' ? `"${c}" = COALESCE(l."${c}", 'custom')` : `"${c}" = l."${c}"`,
  ).join(', ')
  await db.execute(
    sql.raw(`UPDATE "home_settings" h SET ${set}
      FROM "home_settings_locales" l WHERE l."_parent_id" = h."id" AND l."_locale" = 'us'`),
  )

  await db.execute(
    sql.raw(
      COLUMNS.map((c) => `ALTER TABLE "home_settings_locales" DROP COLUMN "${c}";`).join('\n'),
    ),
  )
}
