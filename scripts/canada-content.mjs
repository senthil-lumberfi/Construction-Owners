// One-off Canada content setup, through Payload's Local API (hooks, versions and
// revalidation run as for an editor's save). Dry run unless --apply.
//
//   npx payload run scripts/canada-content.mjs                       # dry run
//   npx payload run scripts/canada-content.mjs -- --with-home        # dry run, plus the home
//   npx payload run scripts/canada-content.mjs -- --with-home --apply --host=<db host prefix>
//
// The `--` matters: without it `payload run` drops the flags (and this runs a dry run).
//
// --apply needs --host, the start of the database host it must run on (printed by the
// dry run), so it can't write to the wrong database. Prints host names only.
//
// Always (the Phase 2 change on the localization database):
//   - Canadian provinces and territories: Available in = Canada only
//   - cities: the same as their province or state
//   - segments: Available in = US and Canada
//   - events: the two sites are fully separate. Events in Canada (their province, or
//     their city's when the province is empty) = Canada only; every other event (a US
//     state, or no place yet) = US only, except the Canadian events in CANADA_NO_PLACE.
// With --with-home, Home settings in the CANADA locale:
//   - hero event: BUILDEX Vancouver (if it's published and on the Canada site)
//   - featured cities: Canadian cities with published Canada events (most events first),
//     as many as the US home has
//   - footer states (Navigation & footer, “By state and province” pinned first, as many
//     as there are): provinces with published Canada events (most events first)
//   - quick links: All events in Canada, Ontario, British Columbia, Canadian Roofing Expo
//     (each only if its page exists on the Canada site)
// and in the US locale only this: cities and states that aren't on the US site are
// removed from the US featured cities and footer states (the US site already leaves
// them out, so its output doesn't change). The US hero and quick links are untouched.
import { getPayload } from 'payload'

import config from '../src/payload.config.ts'

const args = process.argv.slice(2)
const apply = args.includes('--apply')
const withHome = args.includes('--with-home')
const hostArg = args.find((a) => a.startsWith('--host='))?.slice('--host='.length)

const hostOf = (v) => {
  try {
    return new URL(v ?? '').hostname
  } catch {
    return ''
  }
}
const hosts = ['DATABASE_URL', 'DATABASE_URL_UNPOOLED']
  .filter((n) => process.env[n])
  .map((n) => [n, hostOf(process.env[n])])
for (const [n, h] of hosts) console.log(`${n} host: ${h}`)
if (apply && (!hostArg || hosts.some(([, h]) => !h.startsWith(hostArg)))) {
  console.error('STOP: --apply needs --host=<start of the database host above>, and it must match.')
  process.exit(1)
}

const HERO_SLUG = 'buildex-vancouver'
const QUICK_LINKS = [
  { label: 'All events in Canada', path: '/ca/events' },
  { label: 'Ontario', path: '/ca/provinces/ontario', region: 'ontario' },
  { label: 'British Columbia', path: '/ca/provinces/british-columbia', region: 'british-columbia' },
  {
    label: 'Canadian Roofing Expo',
    path: '/ca/events/canadian-roofing-expo',
    event: 'canadian-roofing-expo',
  },
]

const payload = await getPayload({ config })
const all = { limit: 0, depth: 0, pagination: false }
const same = (a, b) => JSON.stringify([...(a ?? [])].sort()) === JSON.stringify([...b].sort())
const changes = []
const note = (s) => changes.push(s)

// ---- Phase 2: provinces, cities, events in Canada ----
const regions = (await payload.find({ collection: 'regions', ...all })).docs
const regionAvail = new Map()
for (const r of regions) {
  const want = r.country === 'CA' ? ['ca'] : (r.availableIn ?? ['us'])
  regionAvail.set(String(r.id), want)
  if (same(r.availableIn, want)) continue
  note(
    `region ${r.name} (${r.country}): ${JSON.stringify(r.availableIn)} -> ${JSON.stringify(want)}`,
  )
  if (apply) await payload.update({ collection: 'regions', id: r.id, data: { availableIn: want } })
}
for (const c of (await payload.find({ collection: 'cities', ...all })).docs) {
  const want = regionAvail.get(String(c.region)) ?? ['us']
  if (same(c.availableIn, want)) continue
  note(`city ${c.name}: ${JSON.stringify(c.availableIn)} -> ${JSON.stringify(want)}`)
  if (apply) await payload.update({ collection: 'cities', id: c.id, data: { availableIn: want } })
}
for (const s of (await payload.find({ collection: 'segments', ...all })).docs) {
  const want = ['us', 'ca']
  if (same(s.availableIn, want)) continue
  note(`segment ${s.label}: ${JSON.stringify(s.availableIn)} -> ${JSON.stringify(want)}`)
  if (apply) await payload.update({ collection: 'segments', id: s.id, data: { availableIn: want } })
}
const caRegionIds = regions.filter((r) => r.country === 'CA').map((r) => r.id)
const caCityIds = (
  await payload.find({ collection: 'cities', where: { region: { in: caRegionIds } }, ...all })
).docs.map((c) => c.id)
// In Canada by its province, or by its city's when the province isn't set.
const caEvents = (
  await payload.find({
    collection: 'events',
    where: { or: [{ region: { in: caRegionIds } }, { city: { in: caCityIds } }] },
    ...all,
  })
).docs
// Canadian events with no place yet (TBA in the client's Canada file): Canada only too.
const CANADA_NO_PLACE = [
  'cawic-national-conference',
  'maestro-technologies-user-conference-rencontre-utilisateurs',
  'remtech-remediation-technologies-symposium',
  'tunnelling-association-of-canada-annual-conference',
]
const noPlace = (
  await payload.find({ collection: 'events', where: { slug: { in: CANADA_NO_PLACE } }, ...all })
).docs
for (const slug of CANADA_NO_PLACE)
  if (!noPlace.some((e) => e.slug === slug)) note(`WARNING: no event with slug ${slug}`)
const caIds = new Set([...caEvents, ...noPlace].map((e) => String(e.id)))
const allEvents = (await payload.find({ collection: 'events', ...all })).docs
// Latest version per event, drafts included: a published event with newer unpublished
// changes would have them replaced by this save, so those are only reported.
const latest = new Map(
  (await payload.find({ collection: 'events', draft: true, ...all })).docs.map((e) => [
    String(e.id),
    e,
  ]),
)
const tally = { ca: 0, us: 0, changed: 0, skipped: 0 }
for (const e of allEvents) {
  const want = caIds.has(String(e.id)) ? ['ca'] : ['us']
  tally[want[0]]++
  if (same(e.availableIn, want)) continue
  const pending = e._status === 'published' && latest.get(String(e.id))?._status === 'draft'
  if (pending) {
    tally.skipped++
    note(
      `SKIPPED (unpublished changes; set it in the admin) event ${e.name}: -> ${JSON.stringify(want)}`,
    )
    continue
  }
  tally.changed++
  note(
    `event ${e.name} [${e._status}]: ${JSON.stringify(e.availableIn)} -> ${JSON.stringify(want)}`,
  )
  if (apply)
    await payload.update({
      collection: 'events',
      id: e.id,
      data: { availableIn: want },
      draft: e._status !== 'published',
    })
}
note(
  `events: ${allEvents.length} (Canada only: ${tally.ca}, US only: ${tally.us}; to change: ${tally.changed}, skipped: ${tally.skipped})`,
)

// ---- --with-home: Home settings, Canada locale only ----
if (withHome) {
  // What the Canada site will show once the step above is applied (a dry run can't
  // read it back, so it's worked out from the planned values).
  const onCanada = (doc, planned) => (planned ?? doc.availableIn ?? []).includes('ca')
  const live = caEvents.filter((e) => e._status === 'published')
  const plannedCity = new Map()
  for (const c of (await payload.find({ collection: 'cities', ...all })).docs)
    plannedCity.set(String(c.id), { ...c, availableIn: regionAvail.get(String(c.region)) })

  const count = (key) => {
    const n = new Map()
    for (const e of live) n.set(String(e[key]), (n.get(String(e[key])) ?? 0) + 1)
    return n
  }
  const byCount = (n, docs) =>
    docs
      .filter((d) => n.has(String(d.id)))
      .sort((a, b) => n.get(String(b.id)) - n.get(String(a.id)) || a.name.localeCompare(b.name))

  const cityCounts = count('city')
  // As many as the US home shows (its featured cities list).
  const usCityCount = (await payload.findGlobal({ slug: 'home-settings', locale: 'us', depth: 0 }))
    .featuredCities?.length
  const cities = byCount(
    cityCounts,
    [...plannedCity.values()].filter((c) => onCanada(c)),
  ).slice(0, usCityCount || undefined)
  const regionCounts = count('region')
  const provinces = byCount(
    regionCounts,
    regions.filter((r) => onCanada(r, regionAvail.get(String(r.id)))),
  )
  const hero = live.find((e) => e.slug === HERO_SLUG)
  const quickLinks = QUICK_LINKS.filter(
    (q) =>
      (!q.region || provinces.some((r) => r.slug === q.region)) &&
      (!q.event || live.some((e) => e.slug === q.event)),
  ).map(({ label, path }) => ({ label, path }))

  const data = {
    ...(hero ? { heroEvent: hero.id } : {}),
    featuredCities: cities.map((c) => c.id),
    quickLinks,
  }
  note(
    `home (Canada) hero event: ${hero ? hero.name : `not set (${HERO_SLUG} isn't published in Canada)`}`,
  )
  note(
    `home (Canada) featured cities: ${cities.map((c) => `${c.name} (${cityCounts.get(String(c.id))})`).join(', ')}`,
  )
  const navData = {
    autoColumns: {
      states: { pin: provinces.map((r) => r.id), maxItems: provinces.length || null },
    },
  }
  note(
    `home (Canada) footer states: ${provinces.map((r) => `${r.name} (${regionCounts.get(String(r.id))})`).join(', ')}`,
  )
  note(`home (Canada) quick links: ${quickLinks.map((q) => `${q.label} -> ${q.path}`).join(' | ')}`)

  // US locale: drop cities and states that aren't on the US site (Canada-only after the
  // step above) from the US featured cities and footer states. The US site leaves them
  // out already, so its output doesn't change; the admin stops warning about them.
  const usBefore = await payload.findGlobal({ slug: 'home-settings', locale: 'us', depth: 0 })
  const navUsBefore = await payload.findGlobal({ slug: 'navigation', locale: 'us', depth: 0 })
  const idOf = (v) => String(v && typeof v === 'object' ? v.id : v)
  const onUs = (avail) => (avail ?? []).includes('us')
  const usCities = (usBefore.featuredCities ?? []).map(idOf)
  const usStates = (navUsBefore.autoColumns?.states?.pin ?? []).map(idOf)
  const keepCities = usCities.filter((id) => onUs(plannedCity.get(id)?.availableIn))
  const keepStates = usStates.filter((id) => onUs(regionAvail.get(id)))
  const nameOf = (list, id) => list.find((d) => String(d.id) === id)?.name ?? id
  const droppedCities = usCities.filter((id) => !keepCities.includes(id))
  const droppedStates = usStates.filter((id) => !keepStates.includes(id))
  const usData = {
    ...(droppedCities.length ? { featuredCities: keepCities.map(Number) } : {}),
  }
  const usNav = droppedStates.length
    ? {
        autoColumns: {
          states: { pin: keepStates.map(Number), maxItems: keepStates.length || null },
        },
      }
    : null
  const cityList = [...plannedCity.values()]
  note(
    `home (US) featured cities: remove ${droppedCities.map((id) => nameOf(cityList, id)).join(', ') || 'nothing'}`,
  )
  note(
    `home (US) footer states: remove ${droppedStates.map((id) => nameOf(regions, id)).join(', ') || 'nothing'}`,
  )

  if (apply) {
    await payload.updateGlobal({ slug: 'home-settings', locale: 'ca', data, depth: 0 })
    await payload.updateGlobal({ slug: 'navigation', locale: 'ca', data: navData, depth: 0 })
    if (Object.keys(usData).length)
      await payload.updateGlobal({ slug: 'home-settings', locale: 'us', data: usData, depth: 0 })
    if (usNav)
      await payload.updateGlobal({ slug: 'navigation', locale: 'us', data: usNav, depth: 0 })
    const usAfter = await payload.findGlobal({ slug: 'home-settings', locale: 'us', depth: 0 })
    const navUsAfter = await payload.findGlobal({ slug: 'navigation', locale: 'us', depth: 0 })
    const rest = (h) =>
      JSON.stringify([idOf(h.heroEvent), h.quickLinks?.map((q) => [q.label, q.path])])
    const lists = (h, n) =>
      JSON.stringify([
        (h.featuredCities ?? []).map(idOf),
        (n.autoColumns?.states?.pin ?? []).map(idOf),
      ])
    console.log('US hero and quick links unchanged:', rest(usBefore) === rest(usAfter))
    console.log(
      'US lists are the planned ones:',
      lists(usAfter, navUsAfter) === JSON.stringify([keepCities, keepStates]),
    )
  }
}

console.log(
  `\n${apply ? 'APPLIED' : 'DRY RUN (add --apply --host=...)'}: ${changes.length} change(s)`,
)
console.log(changes.map((c) => `  - ${c}`).join('\n'))
process.exit(0)
