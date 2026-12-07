import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_email_log_status" ADD VALUE 'skipped_test';
  ALTER TYPE "public"."enum_email_log_status" ADD VALUE 'skipped_no_test_list';
  ALTER TYPE "public"."enum_email_log_status" ADD VALUE 'skipped_no_key';
  ALTER TABLE "visitors" ADD COLUMN "opt_in_consent_at" timestamp(3) with time zone;
  ALTER TABLE "visitors" ADD COLUMN "opt_in_consent_country" varchar;
  ALTER TABLE "visitors" ADD COLUMN "opt_in_consent_wording" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Skipped rows were never sent; the old status type has no value for them.
  await db.execute(sql`
   DELETE FROM "email_log" WHERE "status"::text LIKE 'skipped_%';
  ALTER TABLE "email_log" ALTER COLUMN "status" SET DATA TYPE text;
  ALTER TABLE "email_log" ALTER COLUMN "status" SET DEFAULT 'sent'::text;
  DROP TYPE "public"."enum_email_log_status";
  CREATE TYPE "public"."enum_email_log_status" AS ENUM('sent', 'bounced', 'complained');
  ALTER TABLE "email_log" ALTER COLUMN "status" SET DEFAULT 'sent'::"public"."enum_email_log_status";
  ALTER TABLE "email_log" ALTER COLUMN "status" SET DATA TYPE "public"."enum_email_log_status" USING "status"::"public"."enum_email_log_status";
  ALTER TABLE "visitors" DROP COLUMN "opt_in_consent_at";
  ALTER TABLE "visitors" DROP COLUMN "opt_in_consent_country";
  ALTER TABLE "visitors" DROP COLUMN "opt_in_consent_wording";`)
}
