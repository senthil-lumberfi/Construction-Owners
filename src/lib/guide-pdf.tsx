import 'server-only'

/**
 * Event planning guide PDF (spec §7b). Same copy as the live site's guide, plus the
 * spec's date status row, media partner note and "Prepared for {name}, {company}".
 */
import { readFile } from 'fs/promises'
import path from 'path'
import {
  Document,
  Image,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from '@react-pdf/renderer'

import { range } from './dates'
import { place } from './format'
import type { Event, Sponsor } from './types'

const C = {
  ink: '#1A252B',
  muted: '#56636B',
  line: '#D2D7D9',
  navy: '#13233A',
  orange: '#E8590C',
  paper: '#F3F4F1',
  gold: '#F2B705',
}

const s = StyleSheet.create({
  page: { padding: 48, fontFamily: 'Helvetica', fontSize: 10.5, color: C.ink, lineHeight: 1.5 },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  logo: { width: 150 },
  kicker: { color: C.muted, fontSize: 9.5 },
  h1: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 24,
    lineHeight: 1.15,
    marginTop: 6,
    marginBottom: 8,
  },
  when: { fontSize: 12.5, marginBottom: 4 },
  h2: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 13,
    borderTopWidth: 2,
    borderTopColor: C.ink,
    paddingTop: 7,
    marginTop: 20,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    paddingVertical: 5,
  },
  th: { width: 140, color: C.muted, fontFamily: 'Helvetica-Bold' },
  td: { flex: 1 },
  li: { flexDirection: 'row', marginBottom: 4 },
  num: { width: 16 },
  box: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 6,
    padding: 10,
    marginTop: 14,
    backgroundColor: C.paper,
  },
  partner: { borderLeftWidth: 3, borderLeftColor: C.orange, paddingLeft: 10, marginTop: 16 },
  ad: { backgroundColor: C.navy, color: '#F3F6F8', borderRadius: 6, padding: 12, marginTop: 20 },
  adLink: { color: C.gold },
  link: { color: C.navy },
  foot: { color: C.muted, fontSize: 9, marginTop: 20 },
  pageNo: { position: 'absolute', bottom: 24, right: 48, fontSize: 8.5, color: C.muted },
})

function host(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function Row({ k, v, href }: { k: string; v: string | null | undefined; href?: string }) {
  if (!v) return null
  return (
    <View style={s.row} wrap={false}>
      <Text style={s.th}>{k}</Text>
      {href ? (
        <Link src={href} style={[s.td, s.link]}>
          {v}
        </Link>
      ) : (
        <Text style={s.td}>{v}</Text>
      )}
    </View>
  )
}

function List({ items }: { items: string[] }) {
  return (
    <View>
      {items.map((t, i) => (
        <View key={i} style={s.li} wrap={false}>
          <Text style={s.num}>{i + 1}.</Text>
          <Text style={{ flex: 1 }}>{t}</Text>
        </View>
      ))}
    </View>
  )
}

export interface GuidePdfInput {
  event: Event
  related: Event[]
  sponsor: Sponsor | null
  preparedFor: { name: string; company: string }
  siteUrl: string
}

function GuideDocument({
  event: ev,
  related,
  sponsor,
  preparedFor,
  siteUrl,
  logo,
}: GuidePdfInput & { logo: Buffer | null }) {
  const where = ev.venue ? `${ev.venue}, ${place(ev)}` : place(ev)
  const nearVenue = ev.venue ?? ev.city.name
  const eventUrl = `${siteUrl}/events/${ev.slug}`
  return (
    <Document
      title={`${ev.name}: planning guide`}
      author="Construction Owners"
      subject="2027 event planning guide"
    >
      <Page size="LETTER" style={s.page}>
        <View style={s.top} fixed>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
          {logo ? <Image src={logo} style={s.logo} /> : <Text>Construction Owners</Text>}
          <Text style={s.kicker}>2027 event planning guide</Text>
        </View>
        <Text style={s.kicker}>Construction Owners Events Hub 2027: event guide</Text>
        <Text style={s.h1}>{ev.name}</Text>
        <Text style={s.when}>{range(ev)}</Text>
        <Text style={s.when}>{where}</Text>
        {ev.status === 'cancelled' ? (
          <View style={s.box}>
            <Text>The organizer has cancelled this event.</Text>
          </View>
        ) : null}
        {!ev.datesConfirmed ? (
          <View style={s.box}>
            <Text>
              These dates come from a third-party listing. Confirm them with {ev.organizer} before
              booking travel.
            </Text>
          </View>
        ) : null}

        <Text style={s.h2}>About the event</Text>
        <Text>{ev.about}</Text>

        <Text style={s.h2}>At a glance</Text>
        <Row k="Organizer" v={ev.organizer} />
        <Row k="Format" v={ev.format} />
        <Row k="Trade focus" v={ev.tradeFocus} />
        <Row k="Who attends" v={ev.audience} />
        <Row k="Exhibit floor" v={ev.exhibitFloor} />
        <Row k="Labor model" v={ev.laborModel === 'n/a' ? null : ev.laborModel} />
        <Row k="Date status" v={ev.datesConfirmed ? 'Confirmed' : 'Dates to confirm'} />
        <Row
          k="Official site"
          v={ev.websiteUrl ? host(ev.websiteUrl) : null}
          href={ev.websiteUrl ?? undefined}
        />

        {ev.partnerType === 'partner' ? (
          <View style={s.partner} wrap={false}>
            <Text>
              Construction Owners is a media partner of {ev.name}. Follow our news, floor interviews
              and photos on the event page:{' '}
              <Link src={eventUrl} style={s.link}>
                {host(siteUrl)}/events/{ev.slug}
              </Link>
            </Text>
          </View>
        ) : ev.partnerType === 'coverage' && ev.coverageUrl ? (
          <View style={s.partner} wrap={false}>
            <Text>
              Construction Owners covers this event. Read our coverage:{' '}
              <Link src={ev.coverageUrl} style={s.link}>
                {host(ev.coverageUrl)}
              </Link>
            </Text>
          </View>
        ) : null}

        <Text style={s.h2}>Before you go</Text>
        <List
          items={[
            'Register early. Association events often close discounted rates two to three months out.',
            `Book a hotel inside the event’s room block near ${nearVenue}. Blocks sell out first.`,
            'Pick the five or six sessions that match a problem you’re solving this year, not just the keynote.',
            'List the exhibitors and peers you want to meet and send a note a week ahead to fix a time.',
            'Bring your crew size, payroll setup and current software list. Vendors give better answers with real numbers.',
          ]}
        />

        <Text style={s.h2}>After the event</Text>
        <List
          items={[
            'Write down the three ideas you’ll act on within 30 days and who owns each.',
            'Follow up with every contact within a week while the conversation is fresh.',
          ]}
        />

        {related.length ? (
          <View>
            <Text style={s.h2}>Similar events in 2027</Text>
            {related.map((r) => (
              <View key={r.id} style={s.li} wrap={false}>
                <Text style={s.num}>•</Text>
                <Text style={{ flex: 1 }}>
                  <Link
                    src={`${siteUrl}/events/${r.slug}`}
                    style={[s.link, { fontFamily: 'Helvetica-Bold' }]}
                  >
                    {r.name}
                  </Link>
                  : {range(r)}, {place(r)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {sponsor ? (
          <View style={s.ad} wrap={false}>
            <Text>
              <Text style={{ fontFamily: 'Helvetica-Bold' }}>Sponsored by {sponsor.name}. </Text>
              {sponsor.body}{' '}
              <Link src={sponsor.url} style={s.adLink}>
                {host(sponsor.url)}
              </Link>
            </Text>
          </View>
        ) : null}

        <Text style={s.foot}>
          Prepared for {preparedFor.name}, {preparedFor.company} by ConstructionOwners.com. Details
          can change; check the organizer’s site for the latest.
        </Text>
        <Text
          style={s.pageNo}
          render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
          fixed
        />
      </Page>
    </Document>
  )
}

export function guidePdfFilename(event: Pick<Event, 'slug'>): string {
  return `${event.slug}-planning-guide.pdf`
}

export async function renderGuidePdf(input: GuidePdfInput): Promise<Buffer> {
  const logo = await readFile(path.join(process.cwd(), 'public/brand/logo-full.png')).catch(
    () => null,
  )
  return renderToBuffer(<GuideDocument {...input} logo={logo} />)
}
