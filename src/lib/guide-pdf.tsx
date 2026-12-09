import 'server-only'

/**
 * Event planning guide PDF (spec §7b), with the wording of the design reference's
 * `downloadGuide` (kicker, checklist and partner note are editable in Payload).
 * Events with an uploaded "Planning guide PDF" serve that file instead (see the route).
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

import type { PlanningGuideCopy } from '@/data/copy'

import { longRange, whenText } from './dates'
import { fullPlace } from './format'
import type { Event } from './types'
import { hasContent, joinParts } from '@/lib/hasContent'

const C = {
  ink: '#13233A',
  muted: '#5B6676',
  line: '#E3E6EA',
  brand: '#EC693B',
  tint: '#FDEEE8',
}

const s = StyleSheet.create({
  page: { padding: 48, fontFamily: 'Helvetica', fontSize: 10.5, color: C.ink, lineHeight: 1.5 },
  logo: { width: 130, marginBottom: 22 },
  kicker: {
    color: C.brand,
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  h1: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 22,
    lineHeight: 1.2,
    marginTop: 4,
    marginBottom: 2,
  },
  small: { color: C.muted, fontSize: 9.5 },
  p: { marginTop: 12 },
  table: { marginVertical: 12 },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    paddingVertical: 6,
  },
  th: { width: 120, color: C.muted },
  td: { flex: 1 },
  link: { color: C.ink },
  h3: { fontFamily: 'Helvetica-Bold', fontSize: 12.5, marginTop: 14, marginBottom: 4 },
  li: { flexDirection: 'row', marginBottom: 3 },
  bullet: { width: 12 },
  box: { backgroundColor: C.tint, borderRadius: 6, padding: 10, marginTop: 12 },
  pageNo: { position: 'absolute', bottom: 24, right: 48, fontSize: 8.5, color: C.muted },
})

function Row({ k, v, href }: { k: string; v: string | null | undefined; href?: string }) {
  if (!hasContent(v)) return null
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

export interface GuidePdfInput {
  event: Event
  /** Editable wording (SEO defaults → Planning guide). */
  copy: PlanningGuideCopy
  preparedFor: { name: string; company: string }
}

/** Design reference `downloadGuide`, as a PDF. */
function GuideDocument({
  event: ev,
  copy,
  preparedFor,
  logo,
}: GuidePdfInput & { logo: Buffer | null }) {
  return (
    <Document
      title={`${ev.name} planning guide`}
      author="Construction Owners"
      subject="2027 event planning guide"
    >
      <Page size="LETTER" style={s.page}>
        {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
        {logo ? <Image src={logo} style={s.logo} /> : null}
        {hasContent(copy.kicker) ? <Text style={s.kicker}>{copy.kicker}</Text> : null}
        <Text style={s.h1}>{ev.name}</Text>
        <Text style={s.small}>{joinParts([whenText(ev, longRange), fullPlace(ev)], ' · ')}</Text>
        {ev.status === 'cancelled' ? (
          <View style={s.box}>
            <Text>The organizer has cancelled this event.</Text>
          </View>
        ) : null}
        {hasContent(ev.about) ? <Text style={s.p}>{ev.about}</Text> : null}
        <View style={s.table}>
          <Row k="Organizer" v={ev.organizer} />
          <Row k="Format" v={ev.format} />
          <Row k="Who you’ll meet" v={ev.audience} />
          <Row k="Exhibit floor" v={ev.exhibitFloor} />
          <Row k="Labor model" v={ev.laborModel} />
          <Row
            k="Date status"
            v={
              ev.datesConfirmed
                ? 'Confirmed by the organizer'
                : 'Dates to confirm. Check with the organizer before booking travel.'
            }
          />
          <Row k="Official site" v={ev.websiteUrl} href={ev.websiteUrl ?? undefined} />
        </View>
        {copy.beforeYouGo.length ? <Text style={s.h3}>Before you go</Text> : null}
        {copy.beforeYouGo.map((t, i) => (
          <View key={i} style={s.li} wrap={false}>
            <Text style={s.bullet}>•</Text>
            <Text style={{ flex: 1 }}>{t}</Text>
          </View>
        ))}
        {ev.partnerType === 'partner' && hasContent(copy.partnerNote) ? (
          <View wrap={false}>
            <Text style={s.h3}>Construction Owners coverage</Text>
            <Text>{copy.partnerNote}</Text>
          </View>
        ) : null}
        <Text style={[s.small, { marginTop: 16 }]}>
          Prepared for {preparedFor.name}, {preparedFor.company}.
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
