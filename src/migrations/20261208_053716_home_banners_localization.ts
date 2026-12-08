/**
 * Home banners get the same US / Canada setup as Banners (runs after main's
 * 20261208_045255_home_banners, which created the table without it):
 *
 * - "Available in" (`home_banners_available_in`). Existing Home banners become US only,
 *   like every existing item at launch, so the US homepage shows the same ads as
 *   before. New ones start with both countries ticked (field default).
 * - The wording and link move to `home_banners_locales` (alt, wordmark, headline, body,
 *   button label, link URL): the existing values become the US text; Canada has no rows
 *   yet and falls back to it.
 *
 * Hand-edited from `payload migrate:create` (generated against the localization
 * snapshot, so the JSON snapshot next to this file is the full schema). `down` copies
 * the US text back before dropping the locale table; Canada text is discarded.
 * Payload runs each migration in one transaction, so a failed step changes nothing.
 */
import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

type DB = MigrateUpArgs['db']

const COLUMNS = ['alt', 'wordmark', 'headline', 'body', 'button_label', 'link_url']
const cols = COLUMNS.map((c) => `"${c}"`).join(', ')

async function count(db: DB, query: string): Promise<number> {
  const res = (await db.execute(sql.raw(query))) as unknown as { rows: { n: string | number }[] }
  return Number(res.rows[0]?.n ?? 0)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_home_banners_available_in" AS ENUM('us', 'ca');
  CREATE TABLE "home_banners_available_in" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_home_banners_available_in",
  	"id" serial PRIMARY KEY NOT NULL
  );
  CREATE TABLE "home_banners_locales" (
  	"alt" varchar,
  	"wordmark" varchar,
  	"headline" varchar,
  	"body" varchar,
  	"button_label" varchar,
  	"link_url" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  ALTER TABLE "home_banners_available_in" ADD CONSTRAINT "home_banners_available_in_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."home_banners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_banners_locales" ADD CONSTRAINT "home_banners_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_banners"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "home_banners_available_in_order_idx" ON "home_banners_available_in" USING btree ("order");
  CREATE INDEX "home_banners_available_in_parent_idx" ON "home_banners_available_in" USING btree ("parent_id");
  CREATE UNIQUE INDEX "home_banners_locales_locale_parent_id_unique" ON "home_banners_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_banners_locales_parent_id_idx" ON "home_banners_locales" USING btree ("_parent_id");`)

  // Existing wording becomes the US wording.
  await db.execute(
    sql.raw(
      `INSERT INTO "home_banners_locales" (${cols}, "_locale", "_parent_id")
       SELECT ${cols}, 'us', "id" FROM "home_banners"`,
    ),
  )
  // Existing Home banners: US only, as before.
  await db.execute(
    sql.raw(
      `INSERT INTO "home_banners_available_in" ("order", "parent_id", "value")
       SELECT 1, "id", 'us' FROM "home_banners"`,
    ),
  )
  const banners = await count(db, `SELECT count(*) AS n FROM "home_banners"`)
  const text = await count(db, `SELECT count(*) AS n FROM "home_banners_locales"`)
  const avail = await count(db, `SELECT count(*) AS n FROM "home_banners_available_in"`)
  if (text !== banners || avail !== banners) {
    throw new Error(`home banners: ${banners} rows, copied ${text} texts and ${avail} countries`)
  }

  await db.execute(
    sql.raw(COLUMNS.map((c) => `ALTER TABLE "home_banners" DROP COLUMN "${c}";`).join('\n')),
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(
    sql.raw(COLUMNS.map((c) => `ALTER TABLE "home_banners" ADD COLUMN "${c}" varchar;`).join('\n')),
  )
  // Copy the US wording back (Canada wording is discarded).
  const set = COLUMNS.map((c) => `"${c}" = l."${c}"`).join(', ')
  await db.execute(
    sql.raw(
      `UPDATE "home_banners" AS s SET ${set} FROM "home_banners_locales" AS l
       WHERE l."_parent_id" = s."id" AND l."_locale" = 'us'`,
    ),
  )
  await db.execute(sql`
  DROP TABLE "home_banners_available_in" CASCADE;
  DROP TABLE "home_banners_locales" CASCADE;
  DROP TYPE "public"."enum_home_banners_available_in";`)
}
