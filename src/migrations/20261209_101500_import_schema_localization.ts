/**
 * US / Canada for main's event import schema (20261209_081058): the new text becomes
 * per country, like the other event wording.
 * - Event types: `name` and `slug` move to `event_types_locales`.
 * - Events: the Timing note moves to `events_locales` (and `_events_v_locales`).
 *
 * Existing values become the US values; Canada has none and falls back to the US.
 * Hand-written: `migrate:create` can't run without a terminal (it asks about renames),
 * so the JSON snapshot next to this file was generated from the config the same way.
 *
 * `down` copies the US values back into the old columns before dropping the new ones;
 * Canada values are discarded.
 */
import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

type Rows = { rows: Record<string, unknown>[] }

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE "event_types_locales" (
  	"name" varchar,
  	"slug" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  ALTER TABLE "event_types_locales" ADD CONSTRAINT "event_types_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."event_types"("id") ON DELETE cascade ON UPDATE no action;
  -- The slug index keeps its name but moves to the locales table (slug + locale).
  DROP INDEX "event_types_slug_idx";
  CREATE UNIQUE INDEX "event_types_slug_idx" ON "event_types_locales" USING btree ("slug","_locale");
  CREATE UNIQUE INDEX "event_types_locales_locale_parent_id_unique" ON "event_types_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "event_types_locales_parent_id_idx" ON "event_types_locales" USING btree ("_parent_id");

  INSERT INTO "event_types_locales" ("name", "slug", "_locale", "_parent_id")
    SELECT "name", "slug", 'us', "id" FROM "event_types";

  ALTER TABLE "events_locales" ADD COLUMN "timing_note" varchar;
  ALTER TABLE "_events_v_locales" ADD COLUMN "version_timing_note" varchar;

  -- Every event and version has a US row (the localization migration made them);
  -- add one where a timing note would otherwise be lost.
  INSERT INTO "events_locales" ("_locale", "_parent_id")
    SELECT 'us', e."id" FROM "events" e
    WHERE e."timing_note" IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM "events_locales" l WHERE l."_parent_id" = e."id" AND l."_locale" = 'us');
  INSERT INTO "_events_v_locales" ("_locale", "_parent_id")
    SELECT 'us', v."id" FROM "_events_v" v
    WHERE v."version_timing_note" IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM "_events_v_locales" l WHERE l."_parent_id" = v."id" AND l."_locale" = 'us');
  UPDATE "events_locales" l SET "timing_note" = e."timing_note"
    FROM "events" e WHERE l."_parent_id" = e."id" AND l."_locale" = 'us';
  UPDATE "_events_v_locales" l SET "version_timing_note" = v."version_timing_note"
    FROM "_events_v" v WHERE l."_parent_id" = v."id" AND l."_locale" = 'us';`)

  // Nothing is dropped unless every value arrived.
  const check = (await db.execute(sql`
    SELECT
      (SELECT count(*) FROM "event_types" t WHERE NOT EXISTS (
         SELECT 1 FROM "event_types_locales" l
         WHERE l."_parent_id" = t."id" AND l."_locale" = 'us'
           AND l."name" IS NOT DISTINCT FROM t."name" AND l."slug" IS NOT DISTINCT FROM t."slug"))::int AS "types",
      (SELECT count(*) FROM "events" e WHERE e."timing_note" IS NOT NULL AND NOT EXISTS (
         SELECT 1 FROM "events_locales" l
         WHERE l."_parent_id" = e."id" AND l."_locale" = 'us' AND l."timing_note" = e."timing_note"))::int AS "events",
      (SELECT count(*) FROM "_events_v" v WHERE v."version_timing_note" IS NOT NULL AND NOT EXISTS (
         SELECT 1 FROM "_events_v_locales" l
         WHERE l."_parent_id" = v."id" AND l."_locale" = 'us' AND l."version_timing_note" = v."version_timing_note"))::int AS "versions"`)) as unknown as Rows
  const missing = check.rows[0]
  if (Object.values(missing).some((n) => Number(n) !== 0)) {
    throw new Error(`Copy to the US locale is incomplete: ${JSON.stringify(missing)}`)
  }

  await db.execute(sql`
  ALTER TABLE "event_types" DROP COLUMN "name";
  ALTER TABLE "event_types" DROP COLUMN "slug";
  ALTER TABLE "events" DROP COLUMN "timing_note";
  ALTER TABLE "_events_v" DROP COLUMN "version_timing_note";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "event_types" ADD COLUMN "name" varchar;
  ALTER TABLE "event_types" ADD COLUMN "slug" varchar;
  ALTER TABLE "events" ADD COLUMN "timing_note" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_timing_note" varchar;

  -- The US values, or Canada's for a type that only has a Canada name.
  UPDATE "event_types" t SET "name" = l."name", "slug" = l."slug"
    FROM (SELECT DISTINCT ON ("_parent_id") "_parent_id", "name", "slug" FROM "event_types_locales"
          ORDER BY "_parent_id", ("_locale" = 'us') DESC) l
    WHERE l."_parent_id" = t."id";
  UPDATE "event_types" SET "name" = 'Event type ' || "id" WHERE "name" IS NULL;
  UPDATE "event_types" SET "slug" = 'event-type-' || "id" WHERE "slug" IS NULL;
  UPDATE "events" e SET "timing_note" = l."timing_note"
    FROM "events_locales" l WHERE l."_parent_id" = e."id" AND l."_locale" = 'us';
  UPDATE "_events_v" v SET "version_timing_note" = l."version_timing_note"
    FROM "_events_v_locales" l WHERE l."_parent_id" = v."id" AND l."_locale" = 'us';

  DROP TABLE "event_types_locales" CASCADE;
  ALTER TABLE "event_types" ALTER COLUMN "name" SET NOT NULL;
  ALTER TABLE "event_types" ALTER COLUMN "slug" SET NOT NULL;
  CREATE UNIQUE INDEX "event_types_slug_idx" ON "event_types" USING btree ("slug");
  ALTER TABLE "events_locales" DROP COLUMN "timing_note";
  ALTER TABLE "_events_v_locales" DROP COLUMN "version_timing_note";`)
}
