// Read-only row counts for every table, for before/after checks around a migration.
// Prints the database host name (never the connection string) and the main tables;
// writes every table's count to the JSON file given.
//
//   node --env-file=.env.local scripts/db-counts.mjs counts-before.json
//   node scripts/db-counts.mjs --compare counts-before.json counts-after.json
import { readFileSync, writeFileSync } from 'node:fs'
import pg from 'pg'

const args = process.argv.slice(2)

if (args[0] === '--compare') {
  const [a, b] = args.slice(1).map((f) => JSON.parse(readFileSync(f, 'utf8')))
  const diffs = [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((t) => a[t] !== b[t])
    .map((t) => `${t}: ${a[t] ?? '(none)'} -> ${b[t] ?? '(none)'}`)
  console.log(diffs.length ? diffs.join('\n') : 'Every table has the same count.')
  process.exit(0)
}

const out = args[0]
if (!out) {
  console.error('Usage: node --env-file=.env.local scripts/db-counts.mjs <out.json>')
  process.exit(1)
}
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL is not set.')
  process.exit(1)
}
console.log('Database host:', new URL(url).hostname)

const client = new pg.Client({ connectionString: url })
await client.connect()
try {
  const { rows } = await client.query(
    "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name",
  )
  const counts = {}
  for (const { table_name: t } of rows) {
    counts[t] = (await client.query(`select count(*)::int as n from "${t}"`)).rows[0].n
  }
  writeFileSync(out, JSON.stringify(counts, null, 2))
  const main = ['events', 'guides', 'segments', 'regions', 'cities', 'media', 'banners', 'pages']
    .concat([
      'visitors',
      'rsvps',
      'event_subscriptions',
      'guide_downloads',
      'email_log',
      'users',
      'redirects',
    ])
    .filter((t) => t in counts)
  console.log(`${rows.length} tables -> ${out}`)
  console.log(main.map((t) => `${t}=${counts[t]}`).join('  '))
} finally {
  await client.end()
}
