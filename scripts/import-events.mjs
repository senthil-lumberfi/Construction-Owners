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
 * Rules (the same for every future import):
 * - Columns: Event → name, Start/End date → dates, Month / timing → timing note, City →
 *   city (created if new), State / territory (US codes) or Province / territory (full
 *   names) → state or province (it decides the country), Venue, Event source URL →
 *   official website, Organizer, Likely attendee profiles → who you'll meet, Segment →
 *   segments (split on ";", first = main), Event type → event type.
 * - Segments, event types and cities are reused when the name matches, ignoring capitals,
 *   accents, spacing and punctuation, with "&" = "and". Otherwise they're created
 *   (segments with the neutral colour and icon, editable in the admin).
 * - Empty cells and placeholders (TBA, TBC, TBD, "(typical)", "2026 reference…",
 *   "TBC — 2026: …", "See organizer"…) leave that field empty; the event is still imported.
 * - Existing events are matched by name + year (the year in the name, else the start
 *   year, else the file's year). Only fields the file has a value for are updated; an
 *   empty cell never blanks existing data.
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
import { nameKey } from '../src/lib/format.ts'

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

/* ---------------- main ---------------- */

const payload = await getPayload({ config })
const all = { pagination: false, depth: 0, overrideAccess: true }
const [segDocs, typeDocs, regDocs, cityDocs, eventDocs] = await Promise.all([
  payload.find({ collection: 'segments', ...all, sort: 'sortOrder' }),
  payload.find({ collection: 'event-types', ...all }),
  payload.find({ collection: 'regions', ...all }),
  payload.find({ collection: 'cities', ...all }),
  payload.find({ collection: 'events', ...all }),
])

const segByKey = new Map(segDocs.docs.map((s) => [nameKey(s.label), s]))
const typeByKey = new Map(typeDocs.docs.map((t) => [nameKey(t.name), t]))
const regById = new Map(regDocs.docs.map((r) => [r.id, r]))
const cityById = new Map(cityDocs.docs.map((c) => [c.id, c]))
const idOf = (v) => (v && typeof v === 'object' ? v.id : (v ?? null))

const newSegments = new Map() // key → { label, uses }
const newTypes = new Map() // key → { name, uses }
const newCities = new Map() // key → { name, region, uses }
const warnings = []
const plans = []

const findRegion = (value, country) => {
  const code = value.toUpperCase()
  const pool = (c) => regDocs.docs.filter((r) => !c || r.country === c)
  if (/^[A-Z]{2}$/.test(code)) {
    return pool(country).find((r) => r.code === code) ?? pool().find((r) => r.code === code)
  }
  const k = nameKey(value)
  return (
    pool(country).find((r) => nameKey(r.name) === k) ?? pool().find((r) => nameKey(r.name) === k)
  )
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

    let timing = clean(r.raw.timing, 'Month / timing', warn)
    if (timing) {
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
    if (regionText) {
      region = findRegion(regionText, r.country)
      if (!region) warn('State / province', regionText, 'Unknown state or province: left empty')
    }
    let cityText = clean(r.raw.city, 'City', warn)
    if (cityText) {
      const trimmed = cityText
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
        const found = cityDocs.docs.find(
          (c) => nameKey(c.name) === k && idOf(c.region) === region.id,
        )
        if (found) v.city = { id: found.id, name: found.name }
        else {
          const ck = `${k}|${region.id}`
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
    if (region) v.region = { id: region.id, code: region.code, country: region.country }

    const venue = clean(r.raw.venue, 'Venue', warn)
    if (venue) v.venue = venue
    const url = clean(r.raw.url, 'Event source URL', warn)
    if (url) {
      if (/^https?:\/\/\S+$/i.test(url)) v.websiteUrl = url
      else warn('Event source URL', url, 'Not a web address: left empty')
    }
    const organizer = clean(r.raw.organizer, 'Organizer', warn)
    if (organizer) v.organizer = organizer
    const audience = clean(r.raw.audience, 'Likely attendee profiles', warn)
    if (audience) v.audience = audience

    const segs = []
    for (const part of String(r.raw.segments ?? '').split(';')) {
      const label = clean(part, 'Segment', warn)
      if (!label) continue
      const k = nameKey(label)
      if (segs.some((s) => s.key === k)) continue
      const found = segByKey.get(k)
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
      const k = nameKey(typeText)
      const found = typeByKey.get(k)
      if (found) v.eventType = { key: k, id: found.id, name: found.name }
      else {
        const nt = newTypes.get(k) ?? { name: typeText, uses: 0 }
        nt.uses++
        newTypes.set(k, nt)
        v.eventType = { key: k, name: nt.name }
      }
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

    const matches = existing.filter(
      (x) => x.base === baseKey(name) && (x.year == null || x.year === year),
    )
    if (matches.length > 1) {
      warn(
        'Event',
        name,
        `Matches ${matches.length} existing events (${matches.map((m) => m.doc.id).join(', ')}): row skipped`,
      )
      plans.push({ ...r, action: 'skip', name, values: v, rowWarnings })
      continue
    }
    if (!v.segments) {
      warn('Segment', '', 'No segment: an event needs at least one, row skipped')
      plans.push({ ...r, action: 'skip', name, values: v, rowWarnings })
      continue
    }
    const match = matches[0]?.doc
    // Not matched by name, but an existing event starts the same day with a similar name:
    // probably the same event under another name. Flagged for review, not merged.
    const similar = match
      ? []
      : eventDocs.docs.filter(
          (e) => start && e.startDate?.slice(0, 10) === start && overlap(e.name, name) >= 0.6,
        )
    for (const e of similar) {
      warn(
        'Event',
        name,
        `Possible duplicate of existing event #${e.id} “${e.name}” (same start date, similar name): will be created as a new event`,
      )
    }
    plans.push({
      ...r,
      action: match ? 'update' : 'create',
      name,
      match,
      similar,
      values: v,
      changes: match ? diff(match, v) : [],
      rowWarnings,
    })
  }
}

/** Field changes for an existing event: only fields the file has a value for. */
function diff(doc, v) {
  const out = []
  const day = (s) => (s ? String(s).slice(0, 10) : '')
  const add = (field, from, to) => {
    if (String(from ?? '') !== String(to ?? '')) out.push({ field, from: from ?? '', to: to ?? '' })
  }
  if (v.startDate) {
    add('startDate', day(doc.startDate), v.startDate)
    add('endDate', day(doc.endDate), v.endDate)
  }
  if (v.timingNote && !v.startDate) add('timingNote', doc.timingNote, v.timingNote)
  if (v.region) add('region', regById.get(idOf(doc.region))?.code, v.region.code)
  if (v.city) add('city', cityById.get(idOf(doc.city))?.name, v.city.name)
  for (const f of ['venue', 'websiteUrl', 'organizer', 'audience']) if (v[f]) add(f, doc[f], v[f])
  if (v.segments) {
    const segLabel = (id) => segDocs.docs.find((s) => s.id === id)?.label ?? id
    add(
      'segments',
      (doc.segments ?? []).map((s) => segLabel(idOf(s))).join('; '),
      v.segments.map((s) => s.label).join('; '),
    )
  }
  if (v.eventType) {
    add(
      'eventType',
      typeDocs.docs.find((t) => t.id === idOf(doc.eventType))?.name,
      v.eventType.name,
    )
  }
  return out
}

/* ---------------- applying ---------------- */

const results = new Map() // plan → result text
if (APPLY) {
  let sortOrder = Math.max(0, ...segDocs.docs.map((s) => s.sortOrder ?? 0))
  for (const [k, s] of newSegments) {
    const doc = await payload.create({
      collection: 'segments',
      data: {
        label: s.label,
        color: NEUTRAL_SEGMENT.color,
        icon: NEUTRAL_SEGMENT.icon,
        sortOrder: ++sortOrder,
      },
      overrideAccess: true,
      context: CTX,
    })
    s.id = doc.id
    segByKey.set(k, doc)
  }
  for (const [k, t] of newTypes) {
    const doc = await payload.create({
      collection: 'event-types',
      data: { name: t.name },
      overrideAccess: true,
      context: CTX,
    })
    t.id = doc.id
    typeByKey.set(k, doc)
  }
  for (const c of newCities.values()) {
    const doc = await payload.create({
      collection: 'cities',
      data: { name: c.name, region: c.region.id },
      overrideAccess: true,
      context: CTX,
    })
    c.id = doc.id
  }

  for (const p of plans) {
    if (p.action === 'skip' || (p.action === 'update' && !p.changes.length)) continue
    const v = p.values
    const data = {}
    if (v.startDate)
      Object.assign(data, {
        startDate: `${v.startDate}T00:00:00.000Z`,
        endDate: `${v.endDate}T00:00:00.000Z`,
      })
    if (v.timingNote) data.timingNote = v.timingNote
    if (v.region) data.region = v.region.id
    if (v.city) data.city = v.city.id ?? newCities.get(v.city.newKey).id
    for (const f of ['venue', 'websiteUrl', 'organizer', 'audience']) if (v[f]) data[f] = v[f]
    if (v.segments) data.segments = v.segments.map((s) => s.id ?? segByKey.get(s.key).id)
    if (v.eventType) data.eventType = v.eventType.id ?? typeByKey.get(v.eventType.key).id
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
          overrideAccess: true,
          context: CTX,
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
          overrideAccess: true,
          context: CTX,
        })
        results.set(p, `updated #${p.match.id}`)
      }
    } catch (err) {
      results.set(
        p,
        `FAILED: ${err?.data?.errors?.map((e) => `${e.path}: ${e.message}`).join('; ') || err.message}`,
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

const counts = { create: 0, update: 0, unchanged: 0, skip: 0 }
const actionOf = (p) => (p.action === 'update' && !p.changes.length ? 'no change' : p.action)
for (const p of plans) counts[actionOf(p) === 'no change' ? 'unchanged' : p.action]++

const summaryRows = [
  { k: 'Mode', v: APPLY ? 'APPLIED (changes were saved)' : 'Dry run (nothing was saved)' },
  {
    k: 'Database host',
    v: (process.env.DATABASE_URL ?? '').match(/@([^/:]+)/)?.[1]?.split('.')[0] ?? '',
  },
  { k: 'Files', v: files.map((f) => path.basename(f)).join(', ') },
  { k: 'Rows read', v: plans.length },
  { k: 'Events to create', v: counts.create },
  { k: 'Events to update', v: counts.update },
  { k: 'Matched, nothing to change', v: counts.unchanged },
  { k: 'Rows skipped', v: counts.skip },
  {
    k: 'New events that look like an existing one (see “Possible duplicate of”)',
    v: plans.filter((p) => p.similar?.length).length,
  },
  {
    k: 'Undated (dates to be announced)',
    v: plans.filter((p) => p.action !== 'skip' && !p.values.startDate).length,
  },
  { k: 'New segments', v: newSegments.size },
  { k: 'New event types', v: newTypes.size },
  { k: 'New cities', v: newCities.size },
  { k: 'Warnings', v: warnings.length },
]
sheet(
  'Summary',
  [
    ['Item', 'k', 34],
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
      timing: v.startDate ? '' : (v.timingNote ?? ''),
      city: tag(v.city?.name, v.city && !v.city.id),
      region: v.region?.code ?? '',
      country: v.region?.country ?? '',
      venue: v.venue ?? '',
      url: v.websiteUrl ?? '',
      organizer: v.organizer ?? '',
      type: tag(v.eventType?.name, v.eventType && !v.eventType.id),
      segments: (v.segments ?? []).map((s) => tag(s.label, !s.id)).join('; '),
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
  'New segments',
  [
    ['Segment', 'label', 46],
    ['Events using it', 'uses', 14],
    ['Colour', 'color', 10],
    ['Icon', 'icon', 10],
  ],
  [...newSegments.values()].sort(byUses).map((s) => ({ ...s, ...NEUTRAL_SEGMENT })),
)
sheet(
  'New event types',
  [
    ['Event type', 'name', 50],
    ['Events using it', 'uses', 14],
  ],
  [...newTypes.values()].sort(byUses),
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
    ['Events in this import', 'uses', 18],
  ],
  segDocs.docs.map((s) => ({
    label: s.label,
    uses: plans.filter((p) => p.action !== 'skip' && p.values.segments?.some((x) => x.id === s.id))
      .length,
  })),
)

const out = path.join(DIR, APPLY ? 'applied.xlsx' : 'review.xlsx')
await wb.xlsx.writeFile(out)

console.log(`\n${APPLY ? 'APPLIED' : 'DRY RUN (nothing saved)'}`)
for (const r of summaryRows.slice(1)) console.log(`  ${r.k}: ${r.v}`)
const failed = [...results.values()].filter((x) => x.startsWith('FAILED'))
if (failed.length) console.log(`  Failed saves: ${failed.length} (see the Result column)`)
console.log(`  Review: ${path.relative(ROOT, out)}\n`)
process.exit(failed.length ? 1 : 0)
