import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Top 10 guide rows show each event's audience, as in design/reference-ui.html.
 * Clears the "Why it made the list" texts first seeded from the old live site,
 * only where they are unchanged, so anything an editor wrote stays.
 */
const SEEDED_WHY = [
  'The biggest annual show for self-perform concrete and masonry crews.',
  'Where construction CFOs and controllers compare notes on cash, job costs and payroll.',
  'CEO-level leadership of commercial general contracting, in one room.',
  'About 900 exhibitors and most of the roofing industry’s owners.',
  'The electrical contracting industry’s main event of the year.',
  'The national meeting point for merit-shop contractors.',
  'Residential construction’s biggest week, with KBIS alongside.',
  'North America’s largest HVACR show.',
  'Utility and infrastructure contractors, with acres of working equipment.',
  'Owners of union mechanical firms at their flagship convention.',
]

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "guides_pinned" SET "why" = NULL
    WHERE "why" IN (${sql.join(
      SEEDED_WHY.map((w) => sql`${w}`),
      sql`, `,
    )})
  `)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Content only: the cleared texts are not restored.
}
