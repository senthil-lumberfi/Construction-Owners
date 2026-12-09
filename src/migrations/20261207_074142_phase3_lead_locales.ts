import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_rsvps_locale" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum_event_subscriptions_locale" AS ENUM('us', 'ca');
  CREATE TYPE "public"."enum_guide_downloads_locale" AS ENUM('us', 'ca');
  ALTER TABLE "rsvps" ADD COLUMN "locale" "enum_rsvps_locale" DEFAULT 'us' NOT NULL;
  ALTER TABLE "event_subscriptions" ADD COLUMN "locale" "enum_event_subscriptions_locale" DEFAULT 'us' NOT NULL;
  ALTER TABLE "event_subscriptions" ADD COLUMN "consent_at" timestamp(3) with time zone;
  ALTER TABLE "event_subscriptions" ADD COLUMN "consent_country" varchar;
  ALTER TABLE "event_subscriptions" ADD COLUMN "consent_wording" varchar;
  ALTER TABLE "guide_downloads" ADD COLUMN "locale" "enum_guide_downloads_locale" DEFAULT 'us' NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rsvps" DROP COLUMN "locale";
  ALTER TABLE "event_subscriptions" DROP COLUMN "locale";
  ALTER TABLE "event_subscriptions" DROP COLUMN "consent_at";
  ALTER TABLE "event_subscriptions" DROP COLUMN "consent_country";
  ALTER TABLE "event_subscriptions" DROP COLUMN "consent_wording";
  ALTER TABLE "guide_downloads" DROP COLUMN "locale";
  DROP TYPE "public"."enum_rsvps_locale";
  DROP TYPE "public"."enum_event_subscriptions_locale";
  DROP TYPE "public"."enum_guide_downloads_locale";`)
}
