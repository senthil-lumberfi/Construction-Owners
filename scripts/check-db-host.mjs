// Build guard for the "localization" branch: runs before `payload migrate` in
// `vercel-build` and stops the build unless the database is the Neon
// "localization" branch, so this branch's migrations can never reach another
// database. Prints the host name only, never the connection string.
//
// Remove this guard (or change the allowed host) before this work is merged
// into main, or Production builds will stop here.
const ALLOWED_HOST = 'ep-damp-recipe-bcik0l85'

const fail = (message) => {
  console.error(`\nDatabase guard: ${message}\nStopping the build before any migration runs.\n`)
  process.exit(1)
}

const hostOf = (name) => {
  const value = process.env[name]
  if (!value) return null
  try {
    return new URL(value).hostname
  } catch {
    fail(`${name} is not a valid connection URL.`)
  }
}

const pooled = hostOf('DATABASE_URL')
if (!pooled) fail('DATABASE_URL is not set.')

const checks = [['DATABASE_URL', pooled]]
const unpooled = hostOf('DATABASE_URL_UNPOOLED')
if (unpooled) checks.push(['DATABASE_URL_UNPOOLED', unpooled])

for (const [name, host] of checks) {
  console.log(`Database guard: ${name} host is ${host}`)
  if (!host.startsWith(`${ALLOWED_HOST}.`) && !host.startsWith(`${ALLOWED_HOST}-pooler.`))
    fail(`${name} points at ${host}, not the localization database (${ALLOWED_HOST}).`)
}
console.log('Database guard: OK, this is the localization database.')
