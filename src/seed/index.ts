/**
 * Seed Postgres from the reference data (spec §5 mapping, via src/data/normalize.ts).
 *
 *   npm run seed            create anything missing; leave existing records alone
 *   npm run seed:overwrite  also reset existing records to the reference data
 *
 * Re-runnable: records are matched by slug (segments, cities, events, guides),
 * country + code (regions), name (sponsors, banners) and route (pages). All 43 events are
 * published. An admin user is created only when SEED_ADMIN_EMAIL and
 * SEED_ADMIN_PASSWORD are set; otherwise use the create-first-user screen at /admin.
 */
import config from '@payload-config'
import { getPayload, type CollectionSlug, type Where } from 'payload'

import { FOOTER_STATE_CODES } from '@/data/copy'
import { normalize } from '@/data/normalize'
import { PAGES, SITE_SETTINGS } from '@/data/site'
import { BANNERS, SPONSORS } from '@/data/sponsors'

const overwrite = process.env.SEED_OVERWRITE === '1'
const context = { skipRevalidate: true, seeding: true }

/**
 * The homepage's custom banner starts as the design's Lumber ad (the site-wide Lumber
 * banner's content), so the homepage looks the same as the design.
 */
function homepageBannerSeed(sponsorIds: Map<string, number | string>) {
  const { sponsor, name: _name, active: _active, weight: _weight, ...lumber } = BANNERS[0]
  return {
    mode: 'custom' as const,
    ...lumber,
    sponsor: (sponsorIds.get(sponsor) as number | undefined) ?? null,
    fallbackOutsideDates: false,
  }
}

type Id = number | string

async function main() {
  const payload = await getPayload({ config })
  const data = normalize()
  const stats: Record<string, { created: number; updated: number; kept: number }> = {}

  /** Find by `where`; create when missing, update only with --overwrite. */
  async function upsert(
    collection: CollectionSlug,
    where: Where,
    doc: Record<string, unknown>,
  ): Promise<Id> {
    const s = (stats[collection] ??= { created: 0, updated: 0, kept: 0 })
    const found = await payload.find({
      collection,
      where,
      limit: 1,
      depth: 0,
      draft: false,
      context,
    })
    const existing = found.docs[0] as { id: Id } | undefined
    if (!existing) {
      const created = await payload.create({
        collection,
        data: doc as never,
        context,
        draft: false,
      })
      s.created++
      return (created as { id: Id }).id
    }
    if (overwrite) {
      await payload.update({
        collection,
        id: existing.id,
        data: doc as never,
        context,
        draft: false,
      })
      s.updated++
    } else {
      s.kept++
    }
    return existing.id
  }

  const segmentIds = new Map<string, Id>()
  for (const s of data.segments) {
    const { id, seo: _seo, ...rest } = s
    segmentIds.set(id, await upsert('segments', { slug: { equals: s.slug } }, rest))
  }

  const regionIds = new Map<string, Id>()
  for (const r of data.regions) {
    const { id, seo: _seo, ...rest } = r
    regionIds.set(
      id,
      await upsert(
        'regions',
        { and: [{ country: { equals: r.country } }, { code: { equals: r.code } }] },
        rest,
      ),
    )
  }

  const cityIds = new Map<string, Id>()
  for (const c of data.cities) {
    cityIds.set(
      c.id,
      await upsert(
        'cities',
        { slug: { equals: c.slug } },
        {
          name: c.name,
          slug: c.slug,
          region: regionIds.get(c.region.id),
          tip: c.tip,
        },
      ),
    )
  }

  // Event types: one per distinct name (the reference "format" values).
  const typeIds = new Map<string, Id>()
  for (const name of new Set(data.events.map((e) => e.format).filter(Boolean))) {
    typeIds.set(name, await upsert('event-types', { name: { equals: name } }, { name }))
  }

  const eventIds = new Map<string, Id>()
  for (const e of data.events) {
    const doc = {
      name: e.name,
      slug: e.slug,
      startDate: e.startDate,
      endDate: e.endDate,
      datesConfirmed: e.datesConfirmed,
      status: e.status,
      timingNote: e.timingNote,
      city: e.city ? cityIds.get(e.city.id) : null,
      region: e.region ? regionIds.get(e.region.id) : null,
      venue: e.venue,
      segments: e.segments.map((s) => segmentIds.get(s.id)),
      tradeFocus: e.tradeFocus,
      eventType: typeIds.get(e.format) ?? null,
      audience: e.audience,
      exhibitFloor: e.exhibitFloor,
      laborModel: e.laborModel,
      organizer: e.organizer,
      expectedAttendance: e.expectedAttendance,
      websiteUrl: e.websiteUrl,
      coverageUrl: e.coverageUrl,
      partnerType: e.partnerType,
      about: e.about,
      hubBlurb: e.hubBlurb,
      news: e.news.map(({ id: _id, ...n }) => n),
      // Seed media are placeholders (no files yet): editors upload thumbnails and photos.
      videos: e.videos.map(({ id: _id, thumbnail: _t, ...v }) => v),
      gallery: e.gallery.map(({ id: _id, image: _i, ...g }) => g),
      notifyAttendees: e.notifyAttendees,
      featured: e.featured,
      _status: 'published',
    }
    eventIds.set(e.id, await upsert('events', { slug: { equals: e.slug } }, doc))
  }

  for (const [i, g] of data.guides.entries()) {
    await upsert(
      'guides',
      { slug: { equals: g.slug } },
      {
        title: g.title,
        slug: g.slug,
        linkLabel: g.linkLabel,
        tag: g.tag,
        intro: g.intro,
        filter: {
          segments: g.filter.segments.map((id) => segmentIds.get(id)),
          countries: g.filter.countries,
          regions: g.filter.regions.map((id) => regionIds.get(id)),
          labor: g.filter.labor,
          formatContains: g.filter.formatContains,
          largeExpoOnly: g.filter.largeExpoOnly,
        },
        pinned: g.pinned.map((p) => ({ event: eventIds.get(p.event.id), why: p.why })),
        sortOrder: i,
        isHomepageTop10: g.isHomepageTop10,
        ranked: g.ranked,
      },
    )
  }

  const sponsorIds = new Map<string, Id>()
  for (const s of SPONSORS) {
    sponsorIds.set(s.name, await upsert('sponsors', { name: { equals: s.name } }, { ...s }))
  }
  for (const { sponsor, ...b } of BANNERS) {
    await upsert(
      'banners',
      { name: { equals: b.name } },
      { ...b, sponsor: sponsorIds.get(sponsor) ?? null },
    )
  }

  for (const p of PAGES) {
    await upsert('pages', { route: { equals: p.route } }, { route: p.route, title: p.title })
  }

  // Globals: fill when empty, reset with --overwrite.
  const home = await payload.findGlobal({ slug: 'home-settings', depth: 0 })
  // heroBadge has a default value, so check the fields without one.
  if (overwrite || (!home.heroEvent && !home.quickLinks?.length && !home.featuredCities?.length)) {
    await payload.updateGlobal({
      slug: 'home-settings',
      context,
      data: {
        heroEvent: data.home.heroEvent ? (eventIds.get(data.home.heroEvent.id) as number) : null,
        heroBadge: data.home.heroBadge,
        quickLinks: data.home.quickLinks,
        featuredCities: data.home.featuredCities.map((c) => cityIds.get(c.id) as number),
        heroCopy: data.home.copy.hero,
        featuredCopy: data.home.copy.featured,
        sectionCopy: data.home.copy.sections,
        homepageBanner: homepageBannerSeed(sponsorIds),
      },
    })
  }
  const site = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  if (overwrite || !site.siteName) {
    const { planningGuide, ...rest } = SITE_SETTINGS
    await payload.updateGlobal({
      slug: 'site-settings',
      context,
      data: {
        ...rest,
        planningGuide: {
          ...planningGuide,
          beforeYouGo: planningGuide.beforeYouGo.map((text) => ({ text })),
        },
      },
    })
  }
  // Footer columns (the header links and headings come with the migration): the design's
  // states, then the featured cities, as many as the footer showed.
  const nav = await payload.findGlobal({ slug: 'navigation', depth: 0 })
  const cols = nav.autoColumns
  if (overwrite || (!cols?.states?.pin?.length && !cols?.cities?.pin?.length)) {
    const states = FOOTER_STATE_CODES.flatMap((code) => {
      const r = data.regions.find((x) => x.code === code)
      return r && regionIds.has(r.id) ? [regionIds.get(r.id) as number] : []
    })
    await payload.updateGlobal({
      slug: 'navigation',
      context,
      data: {
        autoColumns: {
          ...cols,
          states: { ...cols?.states, pin: states, maxItems: states.length || null },
          cities: {
            ...cols?.cities,
            pin: data.home.featuredCities.map((c) => cityIds.get(c.id) as number),
            maxItems: 9,
          },
        },
      },
    })
  }

  const email = process.env.SEED_ADMIN_EMAIL
  const password = process.env.SEED_ADMIN_PASSWORD
  if (email && password) {
    const users = await payload.find({
      collection: 'users',
      where: { email: { equals: email } },
      limit: 1,
    })
    if (!users.docs.length) {
      await payload.create({
        collection: 'users',
        data: { email, password, role: 'admin', name: 'Admin' },
      })
      payload.logger.info(`Created admin user ${email}`)
    }
  } else {
    payload.logger.info(
      'SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD not set: create the first user at /admin.',
    )
  }

  for (const [collection, s] of Object.entries(stats)) {
    payload.logger.info(`${collection}: ${s.created} created, ${s.updated} updated, ${s.kept} kept`)
  }
  await payload.destroy()
}

// `payload run` exits as soon as the import resolves, so wait at the top level.
await main()
