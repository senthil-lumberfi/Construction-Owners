import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

import { nameKey, slugify } from '../lib/format'

/**
 * Event import schema:
 * - Dates, city, state and the descriptive fields become optional (drafts already made
 *   their columns nullable, so there's nothing to change for that here).
 * - New "Timing note" (timing_note).
 * - Segments: one segment → an ordered list. Each event's current segment becomes its
 *   first (main) segment, in the published rows and in every saved version.
 * - Event type: the free-text "format" becomes a link to the new Event types collection.
 *   One type per distinct format (names matched ignoring capitals, spacing and & vs and),
 *   then every event and version is linked to its type before the column is dropped.
 * - New segments default to a neutral grey (#6B7280).
 */

type Row = Record<string, unknown>

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "events_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"segments_id" integer
  );

  CREATE TABLE "_events_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"segments_id" integer
  );

  CREATE TABLE "event_types" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  ALTER TABLE "segments" ALTER COLUMN "color" SET DEFAULT '#6B7280';
  ALTER TABLE "events" ADD COLUMN "timing_note" varchar;
  ALTER TABLE "events" ADD COLUMN "event_type_id" integer;
  ALTER TABLE "_events_v" ADD COLUMN "version_timing_note" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_event_type_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "event_types_id" integer;
  ALTER TABLE "events_rels" ADD CONSTRAINT "events_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_rels" ADD CONSTRAINT "events_rels_segments_fk" FOREIGN KEY ("segments_id") REFERENCES "public"."segments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v_rels" ADD CONSTRAINT "_events_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_events_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v_rels" ADD CONSTRAINT "_events_v_rels_segments_fk" FOREIGN KEY ("segments_id") REFERENCES "public"."segments"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "events_rels_order_idx" ON "events_rels" USING btree ("order");
  CREATE INDEX "events_rels_parent_idx" ON "events_rels" USING btree ("parent_id");
  CREATE INDEX "events_rels_path_idx" ON "events_rels" USING btree ("path");
  CREATE INDEX "events_rels_segments_id_idx" ON "events_rels" USING btree ("segments_id");
  CREATE INDEX "_events_v_rels_order_idx" ON "_events_v_rels" USING btree ("order");
  CREATE INDEX "_events_v_rels_parent_idx" ON "_events_v_rels" USING btree ("parent_id");
  CREATE INDEX "_events_v_rels_path_idx" ON "_events_v_rels" USING btree ("path");
  CREATE INDEX "_events_v_rels_segments_id_idx" ON "_events_v_rels" USING btree ("segments_id");
  CREATE UNIQUE INDEX "event_types_slug_idx" ON "event_types" USING btree ("slug");
  CREATE INDEX "event_types_updated_at_idx" ON "event_types" USING btree ("updated_at");
  CREATE INDEX "event_types_created_at_idx" ON "event_types" USING btree ("created_at");
  ALTER TABLE "events" ADD CONSTRAINT "events_event_type_id_event_types_id_fk" FOREIGN KEY ("event_type_id") REFERENCES "public"."event_types"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_event_type_id_event_types_id_fk" FOREIGN KEY ("version_event_type_id") REFERENCES "public"."event_types"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_event_types_fk" FOREIGN KEY ("event_types_id") REFERENCES "public"."event_types"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "events_event_type_idx" ON "events" USING btree ("event_type_id");
  CREATE INDEX "_events_v_version_version_event_type_idx" ON "_events_v" USING btree ("version_event_type_id");
  CREATE INDEX "payload_locked_documents_rels_event_types_id_idx" ON "payload_locked_documents_rels" USING btree ("event_types_id");

  -- Each event's segment becomes its first (main) segment, published and in every version.
  INSERT INTO "events_rels" ("order", "parent_id", "path", "segments_id")
    SELECT 1, "id", 'segments', "segment_id" FROM "events" WHERE "segment_id" IS NOT NULL;
  INSERT INTO "_events_v_rels" ("order", "parent_id", "path", "segments_id")
    SELECT 1, "id", 'version.segments', "version_segment_id" FROM "_events_v"
    WHERE "version_segment_id" IS NOT NULL;`)

  // Event types from the format text, one per name key, named by the most used spelling.
  const formats = await db.execute(sql`
    SELECT "format" AS "name" FROM (
      SELECT trim("format") AS "format", count(*) AS "uses", min("id") AS "first"
      FROM "events" WHERE trim(coalesce("format", '')) <> '' GROUP BY trim("format")
    ) f ORDER BY "uses" DESC, "first"`)
  const versionFormats = await db.execute(sql`
    SELECT DISTINCT trim("version_format") AS "name" FROM "_events_v"
    WHERE trim(coalesce("version_format", '')) <> '' ORDER BY 1`)
  const typeByKey = new Map<string, number>()
  const slugs = new Set<string>()
  for (const r of [...(formats.rows as Row[]), ...(versionFormats.rows as Row[])]) {
    const name = String(r.name)
    const key = nameKey(name)
    if (!key || typeByKey.has(key)) continue
    const base = slugify(name) || 'event-type'
    let slug = base
    for (let n = 2; slugs.has(slug); n++) slug = `${base}-${n}`
    slugs.add(slug)
    const created = await db.execute(
      sql`INSERT INTO "event_types" ("name", "slug") VALUES (${name}, ${slug}) RETURNING "id"`,
    )
    typeByKey.set(key, Number((created.rows as Row[])[0].id))
  }

  // Link every event and version to its type, by the same key.
  const link = async (table: 'events' | '_events_v') => {
    const col = table === 'events' ? sql`"format"` : sql`"version_format"`
    const target = table === 'events' ? sql`"event_type_id"` : sql`"version_event_type_id"`
    const rows = await db.execute(
      sql`SELECT "id", ${col} AS "format" FROM ${sql.identifier(table)} WHERE ${col} IS NOT NULL`,
    )
    for (const r of rows.rows as Row[]) {
      const id = typeByKey.get(nameKey(String(r.format)))
      if (id) {
        await db.execute(
          sql`UPDATE ${sql.identifier(table)} SET ${target} = ${id} WHERE "id" = ${Number(r.id)}`,
        )
      }
    }
  }
  await link('events')
  await link('_events_v')

  await db.execute(sql`
  ALTER TABLE "events" DROP CONSTRAINT "events_segment_id_segments_id_fk";
  ALTER TABLE "_events_v" DROP CONSTRAINT "_events_v_version_segment_id_segments_id_fk";
  DROP INDEX "events_segment_idx";
  DROP INDEX "_events_v_version_version_segment_idx";
  ALTER TABLE "events" DROP COLUMN "segment_id";
  ALTER TABLE "events" DROP COLUMN "format";
  ALTER TABLE "_events_v" DROP COLUMN "version_segment_id";
  ALTER TABLE "_events_v" DROP COLUMN "version_format";`)
}

/**
 * Back to one segment and a text format: the main (first) segment and the type's name
 * are copied back before the new tables go. Extra segments and timing notes are lost.
 */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "events" ADD COLUMN "segment_id" integer;
  ALTER TABLE "events" ADD COLUMN "format" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_segment_id" integer;
  ALTER TABLE "_events_v" ADD COLUMN "version_format" varchar;

  UPDATE "events" e SET "segment_id" = r."segments_id"
    FROM (SELECT DISTINCT ON ("parent_id") "parent_id", "segments_id" FROM "events_rels"
          WHERE "path" = 'segments' AND "segments_id" IS NOT NULL ORDER BY "parent_id", "order") r
    WHERE r."parent_id" = e."id";
  UPDATE "_events_v" v SET "version_segment_id" = r."segments_id"
    FROM (SELECT DISTINCT ON ("parent_id") "parent_id", "segments_id" FROM "_events_v_rels"
          WHERE "path" = 'version.segments' AND "segments_id" IS NOT NULL ORDER BY "parent_id", "order") r
    WHERE r."parent_id" = v."id";
  UPDATE "events" e SET "format" = t."name" FROM "event_types" t WHERE t."id" = e."event_type_id";
  UPDATE "_events_v" v SET "version_format" = t."name" FROM "event_types" t
    WHERE t."id" = v."version_event_type_id";

  ALTER TABLE "events_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_events_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "event_types" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events" DROP CONSTRAINT "events_event_type_id_event_types_id_fk";
  ALTER TABLE "_events_v" DROP CONSTRAINT "_events_v_version_event_type_id_event_types_id_fk";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_event_types_fk";
  DROP INDEX "events_event_type_idx";
  DROP INDEX "_events_v_version_version_event_type_idx";
  DROP INDEX "payload_locked_documents_rels_event_types_id_idx";
  DROP TABLE "events_rels" CASCADE;
  DROP TABLE "_events_v_rels" CASCADE;
  DROP TABLE "event_types" CASCADE;
  ALTER TABLE "segments" ALTER COLUMN "color" DROP DEFAULT;
  ALTER TABLE "events" ADD CONSTRAINT "events_segment_id_segments_id_fk" FOREIGN KEY ("segment_id") REFERENCES "public"."segments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_segment_id_segments_id_fk" FOREIGN KEY ("version_segment_id") REFERENCES "public"."segments"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "events_segment_idx" ON "events" USING btree ("segment_id");
  CREATE INDEX "_events_v_version_version_segment_idx" ON "_events_v" USING btree ("version_segment_id");
  ALTER TABLE "events" DROP COLUMN "timing_note";
  ALTER TABLE "events" DROP COLUMN "event_type_id";
  ALTER TABLE "_events_v" DROP COLUMN "version_timing_note";
  ALTER TABLE "_events_v" DROP COLUMN "version_event_type_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "event_types_id";`)
}
