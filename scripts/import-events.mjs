/**
 * Event import from the client's spreadsheets (sheet "Master events", header on row 5).
 *
 *   npm run import:events                 dry run: writes data/import/review.xlsx, changes nothing
 *   npm run import:events:apply           creates and updates for real (then writes applied.xlsx)
 *                                         (same as `npm run import:events -- apply`; `payload run`
 *                                         drops --flags, so --apply is spelled as a word or env var)
 *   IMPORT_FILES=a.xlsx,b.xlsx …          other files (default: every data/import/*.xlsx
 *                                         except review.xlsx and applied.xlsx)
 *
 * Rules (the same for every future import; the name mappings live in import-mappings.mjs):
 * - Columns: Event → name, Start/End date → dates, Month / timing → timing note (kept only
 *   while the event has no dates, cut at the first " — ", ":" or ";"), City → city (created
 *   if new), State / territory (US codes) or Province / territory (full names) → state or
 *   province (it decides the country), Venue, Event source URL → official website,
 *   Organizer, Likely attendee profiles → who you'll meet (the text before "Executive
 *   presence:"), Segment → segments (split on ";", first = main), Event type → event type.
 * - Names are compared ignoring capitals, accents, spacing and punctuation, with "&" = "and".
 * - Segments: mapped with SEGMENT_MAP, then reused by name; otherwise created with the
 *   neutral colour and icon and not shown on the homepage (both editable in the admin).
 * - Event types: every variant maps to the short list EVENT_TYPES (bracketed notes such as
 *   "(6,000+)" ignored). Existing types are folded into that list too: their events move to
 *   the matching short type and the old type is deleted.
 * - Empty cells and placeholders (TBA, TBC, TBD, "(typical)", "2026 reference…",
 *   "TBC — 2026: …", "See organizer"…) leave that field empty; the event is still imported.
 * - Existing events are matched by name + year (the year in the name, else the start
 *   year, else the file's year), or through EVENT_ALIASES. A matched event only gets the
 *   fields it has empty: existing text, links, dates, places and segments are never
 *   overwritten (other dates in the file are reported as a warning).
 * - New events are published and not featured.
 * - Saves skip page revalidation and attendee update emails: the site picks the changes up
 *   within the hour (or straight away when any event is saved in the admin).
 */
import fs from 'node:fs'
import path from 'node:path'

import ExcelJS from 'exceljs'
import { getPayload } from 'payload'

import config from '@payload-config'
import { NEUTRAL_SEGMENT } from '../src/collections/Taxonomy.ts'
import { nameKey, slugify } from '../src/lib/format.ts'
import {
  CITY_ALIASES,
  EVENT_ALIASES,
  EVENT_TYPES,
  EXTRA_REGIONS,
  KEEP_SEPARATE,
  REGION_PLACEHOLDERS,
  SEGMENT_MAP,
  eventTypeFor,
} from './import-mappings.mjs'

const ROOT = process.cwd()
const DIR = path.join(ROOT, 'data', 'import')
const APPLY =
  process.argv.slice(2).some((a) => /^-*apply$/.test(a)) || process.env.IMPORT_APPLY === '1'
const SHEET = 'Master events'
const HEADER_ROW = 5
const CTX = { skipRevalidate: true }

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/* ---------------- reading ---------------- */

const files = (process.env.IMPORT_FILES?.split(',') ?? fs.readdirSync(DIR))
  .map((f) => f.trim())
  .filter((f) => /\.xlsx$/i.test(f) && !/^(review|applied)\.xlsx$/i.test(path.basename(f)))
  .map((f) => (path.isAbsolute(f) ? f : path.join(DIR, f)))

function cellText(v) {
  if (v == null) return null
  if (v instanceof Date) return v
  if (typeof v === 'object') {
    if ('result' in v) return cellText(v.result)
    if ('text' in v) return String(v.text)
    if ('hyperlink' in v) return String(v.hyperlink)
    if ('richText' in v) return v.richText.map((r) => r.text).join('')
  }
  return typeof v === 'number' ? v : String(v)
}

async function readFile(file) {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(file)
  const ws = wb.getWorksheet(SHEET)
  if (!ws) throw new Error(`${path.basename(file)}: no sheet "${SHEET}"`)
  const headers = ws
    .getRow(HEADER_ROW)
    .values.map((h) => (h == null ? '' : String(cellText(h)).trim()))
  const col = (re) => headers.findIndex((h) => re.test(h))
  const cols = {
    name: col(/^event$/i),
    segments: col(/^segment/i),
    audience: col(/attendee/i),
    start: col(/^start/i),
    end: col(/^end/i),
    timing: col(/timing|month/i),
    city: col(/^city/i),
    region: col(/state|province/i),
    venue: col(/^venue/i),
    url: col(/url|website|link/i),
    organizer: col(/organi[sz]er/i),
    type: col(/event type/i),
  }
  for (const [k, i] of Object.entries(cols)) {
    if (i < 0) throw new Error(`${path.basename(file)}: no column for ${k} in row ${HEADER_ROW}`)
  }
  // The province column (full names) marks a Canadian file; state codes, a US one.
  const country = /province/i.test(headers[cols.region]) ? 'CA' : 'US'
  const fileYear = Number(path.basename(file).match(/20\d\d/)?.[0]) || null
  const rows = []
  ws.eachRow((row, n) => {
    if (n <= HEADER_ROW) return
    const get = (k) => cellText(row.getCell(cols[k]).value)
    const r = Object.fromEntries(Object.keys(cols).map((k) => [k, get(k)]))
    if (Object.values(r).some((v) => v != null && String(v).trim() !== '')) {
      rows.push({ file: path.basename(file), row: n, country, fileYear, raw: r })
    }
  })
  return rows
}

/* ---------------- cleaning ---------------- */

const PLACEHOLDER = [
  /^(tba|tbc|tbd)\b/i, // TBA, TBC — Canada, TBC — 2026: Toronto, TBA (Florida)
  /\(typical\)/i,
  /2026 reference/i,
  /\b2027 not (announced|confirmed)\b/i,
  /^see organi[sz]er$/i,
  /^(various|nationwide|multiple states|local chapter events|n\/?a|-|—|–)$/i,
]
const isPlaceholder = (s) => PLACEHOLDER.some((re) => re.test(s))

/** Cleaned text, or null for empty and placeholder values (noted as a warning). */
function clean(v, field, warn) {
  if (v == null) return null
  if (v instanceof Date) return v
  const s = String(v).replace(/\s+/g, ' ').trim()
  if (!s) return null
  if (isPlaceholder(s)) {
    warn(field, s, 'Placeholder: left empty')
    return null
  }
  return s
}

const isoDay = (d) => d.toISOString().slice(0, 10)

function toDay(v, field, warn) {
  if (v == null) return null
  if (v instanceof Date) return isNaN(v) ? null : isoDay(v)
  if (typeof v === 'number') return isoDay(new Date(Math.round((v - 25569) * 864e5))) // Excel serial
  const s = clean(v, field, warn)
  if (!s) return null
  const d = new Date(`${s}${/^\d{4}-\d\d-\d\d$/.test(s) ? 'T00:00:00Z' : ' UTC'}`)
  if (isNaN(d)) {
    warn(field, s, 'Not a date: left empty')
    return null
  }
  return isoDay(d)
}

const yearIn = (s) => Number(String(s).match(/\b(20\d\d)\b/)?.[1]) || null
/** Words of a name (no year, no short words), for spotting near-identical names. */
const words = (s) =>
  new Set(
    nameKey(String(s).replace(/\b20\d\d\b/g, ' '))
      .split(' ')
      .filter((w) => w.length > 2),
  )
/** Share of the shorter name's words that the other name also has (0–1). */
function overlap(a, b) {
  const x = words(a)
  const y = words(b)
  if (!x.size || !y.size) return 0
  return [...x].filter((w) => y.has(w)).length / Math.min(x.size, y.size)
}
/** The name without its year, as a matching key. */
const baseKey = (name) => nameKey(String(name).replace(/\b20\d\d\b/g, ' '))
const keyed = (obj) => new Map(Object.entries(obj).map(([k, v]) => [nameKey(k), v]))
const isEmpty = (v) => v == null || (typeof v === 'string' && !v.trim())

/* ---------------- main ---------------- */

const payload = await getPayload({ config })
// A dropped database connection (Neon closes idle ones) fails that save, not the whole run:
// the save is reported as FAILED and a re-run picks it up.
const dropped = (err) => console.warn(`  Database connection dropped: ${err.message}`)
payload.db.pool?.on('error', dropped)
payload.db.pool?.on('connect', (client) => client.on('error', dropped))
const all = { pagination: false, depth: 0, overrideAccess: true }
const [segDocs, typeDocs, regDocs, cityDocs, eventDocs] = await Promise.all([
  payload.find({ collection: 'segments', ...all, sort: 'sortOrder' }),
  payload.find({ collection: 'event-types', ...all }),
  payload.find({ collection: 'regions', ...all }),
  payload.find({ collection: 'cities', ...all }),
  payload.find({ collection: 'events', ...all }),
])

const idOf = (v) => (v && typeof v === 'object' ? v.id : (v ?? null))
const segByKey = new Map(segDocs.docs.map((s) => [nameKey(s.label), s]))
const regById = new Map(regDocs.docs.map((r) => [r.id, r]))
const eventBySlug = new Map(eventDocs.docs.map((e) => [e.slug, e]))

const segmentMap = keyed(SEGMENT_MAP)
const eventAliases = keyed(EVENT_ALIASES)
const keepSeparate = keyed(KEEP_SEPARATE)
const cityAliases = keyed(CITY_ALIASES)
const regionPlaceholders = new Set(REGION_PLACEHOLDERS.map(nameKey))

const newRegions = new Map() // code → { name, code, country, uses }
const newSegments = new Map() // key → { label, uses }
const newCities = new Map() // key → { name, region, uses }
const segmentUse = new Map() // file segment key → { from, to, isNew, uses }
const typeUse = new Map() // variant key → { variant, to, uses, existing }
const warnings = []
const plans = []

/* Event types: one row per short type, reusing an existing type where one fits. */
const shortType = (variant) => eventTypeFor(variant, nameKey)
const typeEvents = (t) => eventDocs.docs.filter((e) => idOf(e.eventType) === t.id).length
const typeRows = new Map(
  EVENT_TYPES.map((name) => [name, { name, doc: null, from: null, merged: [] }]),
)
for (const t of [...typeDocs.docs].sort((a, b) => typeEvents(b) - typeEvents(a))) {
  const to = shortType(t.name)
  const k = nameKey(t.name)
  typeUse.set(`existing|${k}`, {
    variant: t.name,
    to: to ?? '',
    uses: typeEvents(t),
    existing: true,
  })
  if (!to) continue // not on the list: left alone (reported)
  const row = typeRows.get(to)
  if (nameKey(to) === k) {
    if (row.doc) row.merged.push(row.doc) // a renamed one gives way to the exact name
    row.doc = t
    row.from = null
  } else if (!row.doc) {
    row.doc = t
    row.from = t.name // renamed to the short name
  } else row.merged.push(t)
}
/** Existing type id → the short type row its events move to. */
const typeRowById = new Map()
for (const row of typeRows.values()) {
  if (row.doc) typeRowById.set(row.doc.id, row)
  for (const t of row.merged) typeRowById.set(t.id, row)
}
const typeAction = (row) => (!row.doc ? 'create' : row.from ? `rename “${row.from}”` : 'keep')

const findRegion = (value, country) => {
  const code = value.toUpperCase()
  const pool = (c) => regDocs.docs.filter((r) => !c || r.country === c)
  const k = nameKey(value)
  const found = /^[A-Z]{2}$/.test(code)
    ? (pool(country).find((r) => r.code === code) ?? pool().find((r) => r.code === code))
    : (pool(country).find((r) => nameKey(r.name) === k) ??
      pool().find((r) => nameKey(r.name) === k))
  if (found) return found
  // A state or territory we add on first use (EXTRA_REGIONS).
  const extra = EXTRA_REGIONS.find((r) => r.code === code || nameKey(r.name) === k)
  if (!extra) return null
  const nr = newRegions.get(extra.code) ?? { ...extra, uses: 0 }
  nr.uses++
  newRegions.set(extra.code, nr)
  return nr
}

const existing = eventDocs.docs.map((e) => ({
  doc: e,
  base: baseKey(e.name),
  year: yearIn(e.name) ?? (e.startDate ? Number(e.startDate.slice(0, 4)) : null),
}))
const seenKeys = new Map()

for (const file of files) {
  for (const r of await readFile(file)) {
    const rowWarnings = []
    const warn = (field, value, message) => {
      const w = {
        file: r.file,
        row: r.row,
        event: String(r.raw.name ?? ''),
        field,
        value: String(value ?? ''),
        message,
      }
      rowWarnings.push(w)
      warnings.push(w)
    }
    const name = clean(r.raw.name, 'Event', warn)
    if (!name) {
      warn('Event', '', 'No event name: row skipped')
      plans.push({ ...r, action: 'skip', name: '', values: {}, rowWarnings })
      continue
    }
    const v = {}

    // Dates: a pair, or none.
    let start = toDay(r.raw.start, 'Start date', warn)
    let end = toDay(r.raw.end, 'End date', warn)
    if (start && !end) {
      warn('End date', '', 'No end date: the start date is used for both')
      end = start
    }
    if (end && !start) {
      warn('Start date', '', 'No start date: the end date is used for both')
      start = end
    }
    if (start && end && end < start) {
      warn('End date', end, 'End date is before the start date: dates left empty')
      start = end = null
    }
    if (start && end) Object.assign(v, { startDate: start, endDate: end })

    // Timing note: only for an event without dates, and only its first part.
    let timing = clean(r.raw.timing, 'Month / timing', warn)
    if (timing && !v.startDate) {
      const short = timing.split(/\s+[—–]\s+|:|;/)[0].trim()
      if (short && short !== timing) {
        warn('Month / timing', timing, `Shortened to “${short}”`)
        timing = short
      }
      const m = MONTHS.find(
        (mo) => mo.slice(0, 3).toLowerCase() === timing.toLowerCase().replace(/\.$/, ''),
      )
      if (m) timing = m
      if (timing.length > 60)
        warn('Month / timing', timing, 'Long timing note: consider shortening it in the admin')
      v.timingNote = timing
    }

    // State or province, then the city.
    const regionText = clean(r.raw.region, 'State / province', warn)
    let region = null
    if (regionText && regionPlaceholders.has(nameKey(regionText))) {
      warn('State / province', regionText, 'The whole country: left empty')
    } else if (regionText) {
      region = findRegion(regionText, r.country)
      if (!region) warn('State / province', regionText, 'Unknown state or province: left empty')
    }
    let cityText = clean(r.raw.city, 'City', warn)
    if (cityText) {
      const trimmed =
        cityAliases.get(nameKey(cityText)) ??
        cityText
          .replace(/\s+area$/i, '')
          .replace(/\s*\([^)]*\)\s*$/, '')
          .trim()
      if (trimmed !== cityText) {
        warn('City', cityText, `Imported as “${trimmed}”`)
        cityText = trimmed
      }
      if (/[/;]/.test(cityText)) warn('City', cityText, 'Looks like more than one city: check it')
    }
    if (cityText) {
      const k = nameKey(cityText)
      if (region) {
        const found = region.id
          ? cityDocs.docs.find((c) => nameKey(c.name) === k && idOf(c.region) === region.id)
          : null
        if (found) v.city = { id: found.id, name: found.name }
        else {
          const ck = `${k}|${region.code}|${region.country}`
          const nc = newCities.get(ck) ?? { name: cityText, region, uses: 0 }
          nc.uses++
          newCities.set(ck, nc)
          v.city = { newKey: ck, name: nc.name }
        }
      } else {
        const matches = cityDocs.docs.filter((c) => nameKey(c.name) === k)
        if (matches.length === 1) {
          v.city = { id: matches[0].id, name: matches[0].name }
          region = regById.get(idOf(matches[0].region)) ?? null
          warn(
            'City',
            cityText,
            `No state in the file: used the existing city in ${region?.code ?? '?'}`,
          )
        } else {
          warn('City', cityText, 'No state or province, so the city can’t be created: left empty')
        }
      }
    }
    if (region) v.region = region // an existing region doc, or a new one (id set on apply)

    const venue = clean(r.raw.venue, 'Venue', warn)
    if (venue) v.venue = venue
    const url = clean(r.raw.url, 'Event source URL', warn)
    if (url) {
      if (/^https?:\/\/\S+$/i.test(url)) v.websiteUrl = url
      else warn('Event source URL', url, 'Not a web address: left empty')
    }
    const organizer = clean(r.raw.organizer, 'Organizer', warn)
    if (organizer) v.organizer = organizer
    // Who you'll meet: the profiles, without the "Executive presence: … Functions: …" notes.
    const audience = clean(r.raw.audience, 'Likely attendee profiles', warn)
      ?.split(/\s*Executive presence:/i)[0]
      .replace(/[\s.;,]+$/, '')
    if (audience) v.audience = audience

    const segs = []
    for (const part of String(r.raw.segments ?? '').split(';')) {
      const fileLabel = clean(part, 'Segment', warn)
      if (!fileLabel) continue
      const label = segmentMap.get(nameKey(fileLabel)) ?? fileLabel
      const k = nameKey(label)
      const found = segByKey.get(k)
      const use = segmentUse.get(nameKey(fileLabel)) ?? {
        from: fileLabel,
        to: found?.label ?? label,
        isNew: !found,
        uses: 0,
      }
      use.uses++
      segmentUse.set(nameKey(fileLabel), use)
      if (segs.some((s) => s.key === k)) continue
      if (found) segs.push({ key: k, id: found.id, label: found.label })
      else {
        const ns = newSegments.get(k) ?? { label, uses: 0 }
        ns.uses++
        newSegments.set(k, ns)
        segs.push({ key: k, label: ns.label })
      }
    }
    if (segs.length) v.segments = segs

    const typeText = clean(r.raw.type, 'Event type', warn)
    if (typeText) {
      const to = shortType(typeText)
      const use = typeUse.get(nameKey(typeText)) ?? { variant: typeText, to: to ?? '', uses: 0 }
      use.uses++
      typeUse.set(nameKey(typeText), use)
      if (to) v.eventType = typeRows.get(to)
      else warn('Event type', typeText, 'Not on the event type list: left empty')
    }

    // Same event twice in the files: keep the first.
    const year = yearIn(name) ?? (start ? Number(start.slice(0, 4)) : r.fileYear)
    const key = `${baseKey(name)}|${year}`
    if (seenKeys.has(key)) {
      warn('Event', name, `Same event as ${seenKeys.get(key)}: row skipped`)
      plans.push({ ...r, action: 'skip', name, values: v, rowWarnings })
      continue
    }
    seenKeys.set(key, `${r.file} row ${r.row}`)

    const alias = eventBySlug.get(eventAliases.get(nameKey(name)))
    const matches = alias
      ? [{ doc: alias }]
      : existing.filter((x) => x.base === baseKey(name) && (x.year == null || x.year === year))
    if (matches.length > 1) {
      warn(
        'Event',
        name,
        `Matches ${matches.length} existing events (${matches.map((m) => m.doc.id).join(', ')}): row skipped`,
      )
      plans.push({ ...r, action: 'skip', name, values: v, rowWarnings })
      continue
    }
    const match = matches[0]?.doc
    if (!match && !v.segments) {
      warn('Segment', '', 'No segment: an event needs at least one, row skipped')
      plans.push({ ...r, action: 'skip', name, values: v, rowWarnings })
      continue
    }
    // Not matched by name, but an existing event starts the same day with a similar name:
    // probably the same event under another name. Flagged for review, not merged.
    const separate = keepSeparate.get(nameKey(name)) ?? []
    const similar = match
      ? []
      : eventDocs.docs.filter(
          (e) =>
            start &&
            e.startDate?.slice(0, 10) === start &&
            overlap(e.name, name) >= 0.6 &&
            !separate.includes(e.slug),
        )
    for (const e of similar) {
      warn(
        'Event',
        name,
        `Possible duplicate of existing event #${e.id} “${e.name}” (same start date, similar name): will be created as a new event`,
      )
    }
    if (match) {
      const { data, changes } = fillEmpty(match, v, warn)
      plans.push({ ...r, action: 'update', name, match, values: v, data, changes, rowWarnings })
    } else {
      plans.push({
        ...r,
        action: 'create',
        name,
        similar,
        values: v,
        data: v,
        changes: [],
        rowWarnings,
      })
    }
  }
}

/** For an existing event: the file's values for the fields it has empty, and its type moved onto the short list. */
function fillEmpty(doc, v, warn) {
  const data = {}
  const changes = []
  const day = (s) => (s ? String(s).slice(0, 10) : '')
  const set = (field, from, to, value = to) => {
    data[field] = value
    changes.push({ field, from: from ?? '', to: to ?? '' })
  }
  if (v.startDate) {
    if (!doc.startDate) {
      set('startDate', '', v.startDate)
      set('endDate', '', v.endDate)
    } else if (day(doc.startDate) !== v.startDate || day(doc.endDate) !== v.endDate) {
      warn(
        'Start date',
        `${v.startDate} – ${v.endDate}`,
        `The file has other dates: kept ours (${day(doc.startDate)} – ${day(doc.endDate)})`,
      )
    }
  }
  if (v.timingNote && !doc.startDate && !data.startDate && isEmpty(doc.timingNote))
    set('timingNote', '', v.timingNote)
  // The place: only when ours is empty, and never a city outside the state we already have.
  const ourRegion = regById.get(idOf(doc.region))
  if (!doc.city && v.city) {
    if (ourRegion && v.region && ourRegion.id !== v.region.id) {
      warn(
        'City',
        v.city.name,
        `In ${v.region.code}, but ours is in ${ourRegion.code}: city left empty`,
      )
    } else {
      set('city', '', v.city.name, v.city)
      if (!ourRegion && v.region) set('region', '', v.region.code, v.region)
    }
  } else if (!doc.city && !ourRegion && v.region) set('region', '', v.region.code, v.region)
  for (const f of ['venue', 'websiteUrl', 'organizer', 'audience'])
    if (v[f] && isEmpty(doc[f])) set(f, '', v[f])
  if (v.segments && !doc.segments?.length)
    set('segments', '', v.segments.map((s) => s.label).join('; '), v.segments)
  const current = typeDocs.docs.find((t) => t.id === idOf(doc.eventType))
  if (!current && v.eventType) set('eventType', '', v.eventType.name, v.eventType)
  const retype = retypeOf(doc)
  if (retype) set('eventType', current?.name, retype.name, retype)
  return { data, changes }
}

/** The short type an existing event moves to, if its type is being renamed away or merged. */
function retypeOf(doc) {
  const row = typeRowById.get(idOf(doc.eventType))
  if (!row) return null
  const current = typeDocs.docs.find((t) => t.id === idOf(doc.eventType))
  return row.doc?.id === current.id && !row.from ? null : row
}

// Existing events not in the files whose type moves onto the short list.
const inFiles = new Set(plans.filter((p) => p.match).map((p) => p.match.id))
for (const doc of eventDocs.docs) {
  if (inFiles.has(doc.id)) continue
  const row = retypeOf(doc)
  if (!row) continue
  const from = typeDocs.docs.find((t) => t.id === idOf(doc.eventType))?.name
  // A rename keeps the same type record: nothing to save on the event itself.
  const data = row.doc?.id === idOf(doc.eventType) ? {} : { eventType: row }
  plans.push({
    file: '(existing)',
    row: '',
    action: 'retype',
    name: doc.name,
    match: doc,
    values: {},
    data,
    changes: [{ field: 'eventType', from, to: row.name }],
    rowWarnings: [],
  })
}
// A renamed type keeps its id: events on it need no save for the type alone.
for (const p of plans) {
  if (p.data?.eventType && p.data.eventType.doc?.id === idOf(p.match?.eventType)) {
    delete p.data.eventType
  }
}

/* ---------------- applying ---------------- */

const results = new Map() // plan → result text
const failures = []
async function attempt(label, fn) {
  try {
    return await fn()
  } catch (err) {
    const msg = err?.data?.errors?.map((e) => `${e.path}: ${e.message}`).join('; ') || err.message
    failures.push(`${label}: ${msg}`)
    return null
  }
}
const opts = { overrideAccess: true, context: CTX }

// What happens to the types, worked out before applying changes the records.
const typePlan = new Map([...typeRows.values()].map((row) => [row, typeAction(row)]))
const typeSummary = `${EVENT_TYPES.length} (${[...typePlan.values()].filter((a) => a === 'create').length} new, ${[...typeRows.values()].filter((r) => r.from).length} renamed, ${[...typeRows.values()].reduce((n, r) => n + r.merged.length, 0)} old ones merged and deleted)`

if (APPLY) {
  for (const r of newRegions.values()) {
    const doc = await payload.create({
      collection: 'regions',
      data: { name: r.name, code: r.code, country: r.country },
      ...opts,
    })
    r.id = doc.id
  }
  let sortOrder = Math.max(0, ...segDocs.docs.map((s) => s.sortOrder ?? 0))
  for (const [k, s] of newSegments) {
    const doc = await payload.create({
      collection: 'segments',
      data: {
        label: s.label,
        color: NEUTRAL_SEGMENT.color,
        icon: NEUTRAL_SEGMENT.icon,
        sortOrder: ++sortOrder,
        showOnHomepage: false,
      },
      ...opts,
    })
    s.id = doc.id
    segByKey.set(k, doc)
  }
  for (const row of typeRows.values()) {
    if (!row.doc) {
      row.doc = await payload.create({
        collection: 'event-types',
        data: { name: row.name },
        ...opts,
      })
    } else if (row.from) {
      row.doc = await payload.update({
        collection: 'event-types',
        id: row.doc.id,
        data: { name: row.name, slug: slugify(row.name) },
        ...opts,
      })
    }
  }
  for (const c of newCities.values()) {
    const doc = await payload.create({
      collection: 'cities',
      data: { name: c.name, region: c.region.id },
      ...opts,
    })
    c.id = doc.id
  }

  for (const p of plans) {
    if (p.action === 'skip' || (p.action !== 'create' && !Object.keys(p.data).length)) {
      if (p.action === 'retype') results.set(p, 'renamed type')
      continue
    }
    const d = p.data
    const data = {}
    if (d.startDate)
      Object.assign(data, {
        startDate: `${d.startDate}T00:00:00.000Z`,
        endDate: `${d.endDate}T00:00:00.000Z`,
      })
    if (d.timingNote) data.timingNote = d.timingNote
    if (d.region) data.region = d.region.id
    if (d.city) data.city = d.city.id ?? newCities.get(d.city.newKey).id
    for (const f of ['venue', 'websiteUrl', 'organizer', 'audience']) if (d[f]) data[f] = d[f]
    if (d.segments) data.segments = d.segments.map((s) => s.id ?? segByKey.get(s.key).id)
    if (d.eventType) data.eventType = d.eventType.doc.id
    try {
      if (p.action === 'create') {
        const doc = await payload.create({
          collection: 'events',
          data: {
            name: p.name,
            ...data,
            _status: 'published',
            featured: false,
            partnerType: 'none',
            status: 'scheduled',
          },
          ...opts,
        })
        results.set(p, `created #${doc.id}`)
      } else {
        // Keep the event's own state: published stays published, a draft stays a draft.
        const draft = p.match._status === 'draft'
        await payload.update({
          collection: 'events',
          id: p.match.id,
          data: { ...data, _status: draft ? 'draft' : 'published' },
          draft,
          ...opts,
        })
        results.set(p, `updated #${p.match.id}`)
      }
    } catch (err) {
      const msg = err?.data?.errors?.map((e) => `${e.path}: ${e.message}`).join('; ') || err.message
      results.set(p, `FAILED: ${msg}`)
    }
  }

  // Old types folded into the short list, now without events.
  for (const row of typeRows.values()) {
    for (const t of row.merged) {
      await attempt(`delete event type “${t.name}”`, () =>
        payload.delete({ collection: 'event-types', id: t.id, ...opts }),
      )
    }
  }
}

/* ---------------- review workbook ---------------- */

const wb = new ExcelJS.Workbook()
const sheet = (name, columns, rows) => {
  const ws = wb.addWorksheet(name)
  ws.columns = columns.map(([header, key, width]) => ({ header, key, width }))
  ws.getRow(1).font = { bold: true }
  ws.views = [{ state: 'frozen', ySplit: 1 }]
  for (const r of rows) ws.addRow(r)
  if (rows.length)
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } }
  ws.columns.forEach((c) => (c.alignment = { vertical: 'top', wrapText: true }))
  return ws
}

const actionOf = (p) =>
  p.action === 'update' && !p.changes.length
    ? 'no change'
    : p.action === 'retype'
      ? 'type only'
      : p.action
const counts = { create: 0, update: 0, 'no change': 0, skip: 0, 'type only': 0 }
for (const p of plans) counts[actionOf(p)]++
const fileRows = plans.filter((p) => p.action !== 'retype')
const typeCount = (row) => ({
  fileEvents: fileRows.filter((p) => p.action === 'create' && p.data.eventType === row).length,
  existingEvents: eventDocs.docs.filter((e) => typeRowById.get(idOf(e.eventType)) === row).length,
})

const summaryRows = [
  { k: 'Mode', v: APPLY ? 'APPLIED (changes were saved)' : 'Dry run (nothing was saved)' },
  {
    k: 'Database host',
    v: (process.env.DATABASE_URL ?? '').match(/@([^/:]+)/)?.[1]?.split('.')[0] ?? '',
  },
  { k: 'Files', v: files.map((f) => path.basename(f)).join(', ') },
  { k: 'Rows read', v: fileRows.length },
  { k: 'Events to create', v: counts.create },
  { k: 'Existing events to fill in (empty fields only)', v: counts.update },
  { k: 'Matched, nothing to fill in', v: counts['no change'] },
  { k: 'Rows skipped', v: counts.skip },
  { k: 'Other existing events whose type changes', v: counts['type only'] },
  {
    k: 'New events that look like an existing one (see “Possible duplicate of”)',
    v: plans.filter((p) => p.similar?.length).length,
  },
  {
    k: 'Undated new events (dates to be announced)',
    v: plans.filter((p) => p.action === 'create' && !p.values.startDate).length,
  },
  { k: 'New segments (not on the homepage)', v: newSegments.size },
  {
    k: 'Event types after the import',
    v: typeSummary,
  },
  {
    k: 'New states / provinces',
    v: [...newRegions.values()].map((r) => `${r.name} (${r.code}, ${r.country})`).join(', ') || 0,
  },
  { k: 'New cities', v: newCities.size },
  { k: 'Warnings', v: warnings.length },
]
if (failures.length) summaryRows.push({ k: 'Other failures', v: failures.join('\n') })
sheet(
  'Summary',
  [
    ['Item', 'k', 44],
    ['Value', 'v', 80],
  ],
  summaryRows,
)

sheet(
  'Events',
  [
    ['Action', 'action', 11],
    ['Result', 'result', 14],
    ['File', 'file', 18],
    ['Row', 'row', 6],
    ['Event', 'name', 38],
    ['Existing event', 'match', 30],
    ['Possible duplicate of', 'similar', 30],
    ['Changes (existing events)', 'changes', 50],
    ['Start', 'start', 11],
    ['End', 'end', 11],
    ['Timing note', 'timing', 22],
    ['City', 'city', 16],
    ['State / province', 'region', 9],
    ['Country', 'country', 8],
    ['Venue', 'venue', 26],
    ['Official website', 'url', 30],
    ['Organizer', 'organizer', 26],
    ['Event type', 'type', 22],
    ['Segments (main first)', 'segments', 36],
    ['Who you’ll meet', 'audience', 50],
    ['Warnings', 'warnings', 50],
  ],
  plans.map((p) => {
    const v = p.values
    const tag = (x, isNew) => (x ? `${x}${isNew ? ' (new)' : ''}` : '')
    return {
      action: actionOf(p),
      result: results.get(p) ?? '',
      file: p.file,
      row: p.row,
      name: p.name,
      match: p.match ? `#${p.match.id} ${p.match.name}` : '',
      similar: (p.similar ?? []).map((e) => `#${e.id} ${e.name}`).join('\n'),
      changes: (p.changes ?? []).map((c) => `${c.field}: “${c.from}” → “${c.to}”`).join('\n'),
      start: v.startDate ?? '',
      end: v.endDate ?? '',
      timing: v.timingNote ?? '',
      city: tag(v.city?.name, v.city && !v.city.id),
      region: tag(
        v.region?.code,
        v.region && newRegions.has(v.region.code) && !regById.has(v.region.id),
      ),
      country: v.region?.country ?? '',
      venue: v.venue ?? '',
      url: v.websiteUrl ?? '',
      organizer: v.organizer ?? '',
      type: v.eventType?.name ?? '',
      segments: (v.segments ?? [])
        .map((s) => tag(s.label, !segDocs.docs.some((d) => d.id === s.id)))
        .join('; '),
      audience: v.audience ?? '',
      warnings: p.rowWarnings
        .map((w) => `${w.field}: ${w.message}${w.value ? ` (“${w.value}”)` : ''}`)
        .join('\n'),
    }
  }),
)
const byUses = (a, b) =>
  b.uses - a.uses || String(a.label ?? a.name).localeCompare(String(b.label ?? b.name))
sheet(
  'Segment mapping',
  [
    ['Segment in the file', 'from', 46],
    ['Imported as', 'to', 30],
    ['New segment?', 'isNew', 13],
    ['Rows', 'uses', 8],
  ],
  [...segmentUse.values()]
    .sort((a, b) => a.to.localeCompare(b.to) || b.uses - a.uses)
    .map((s) => ({ ...s, isNew: s.isNew ? 'new' : '' })),
)
sheet(
  'New segments',
  [
    ['Segment', 'label', 46],
    ['Events using it', 'uses', 14],
    ['Colour', 'color', 10],
    ['Icon', 'icon', 10],
    ['On homepage', 'home', 12],
  ],
  [...newSegments.values()].sort(byUses).map((s) => ({ ...s, ...NEUTRAL_SEGMENT, home: 'no' })),
)
sheet(
  'Event types',
  [
    ['Event type', 'name', 24],
    ['Record', 'action', 40],
    ['Old types merged into it (then deleted)', 'merged', 50],
    ['New events', 'fileEvents', 11],
    ['Existing events', 'existingEvents', 15],
  ],
  [...typeRows.values()].map((row) => ({
    name: row.name,
    action: typePlan.get(row),
    merged: row.merged.map((t) => t.name).join('\n'),
    ...typeCount(row),
  })),
)
sheet(
  'Event type mapping',
  [
    ['Event type in the file / existing type', 'variant', 50],
    ['Becomes', 'to', 22],
    ['Where', 'where', 16],
    ['Events', 'uses', 8],
  ],
  [...typeUse.values()]
    .sort((a, b) => a.to.localeCompare(b.to) || b.uses - a.uses)
    .map((t) => ({
      ...t,
      to: t.to || '(not mapped: left empty)',
      where: t.existing ? 'existing type' : 'file',
    })),
)
sheet(
  'New cities',
  [
    ['City', 'name', 26],
    ['State / province', 'code', 14],
    ['Country', 'country', 9],
    ['Events', 'uses', 8],
  ],
  [...newCities.values()]
    .sort(byUses)
    .map((c) => ({ name: c.name, code: c.region.code, country: c.region.country, uses: c.uses })),
)
sheet(
  'Warnings',
  [
    ['File', 'file', 18],
    ['Row', 'row', 6],
    ['Event', 'event', 38],
    ['Field', 'field', 18],
    ['Value', 'value', 40],
    ['Warning', 'message', 60],
  ],
  warnings,
)
sheet(
  'Existing segments',
  [
    ['Segment', 'label', 40],
    ['On homepage', 'home', 12],
    ['New events in this import', 'uses', 22],
  ],
  segDocs.docs.map((s) => ({
    label: s.label,
    home: s.showOnHomepage ? 'yes' : 'no',
    uses: plans.filter(
      (p) => p.action === 'create' && p.values.segments?.some((x) => x.id === s.id),
    ).length,
  })),
)

const out = path.join(DIR, APPLY ? 'applied.xlsx' : 'review.xlsx')
await wb.xlsx.writeFile(out)

console.log(`\n${APPLY ? 'APPLIED' : 'DRY RUN (nothing saved)'}`)
for (const r of summaryRows.slice(1)) console.log(`  ${r.k}: ${r.v}`)
const failed = [...results.values()].filter((x) => x.startsWith('FAILED'))
if (failed.length) console.log(`  Failed saves: ${failed.length} (see the Result column)`)
console.log(`  Review: ${path.relative(ROOT, out)}\n`)
process.exit(failed.length || failures.length ? 1 : 0)
