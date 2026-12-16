/**
 * Shared email layout and event card (spec §7d): brand style with Archivo falling
 * back to Arial, navy and orange, the event's name, dates and location, an official
 * site button, "Add to calendar", "View my events" (attendees only) and unsubscribe.
 * The footer carries the company's postal address and social links (Site settings).
 */
import {
  Body,
  Button,
  Container,
  Head,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components'
import { Fragment, type ReactNode } from 'react'

import type { SocialLink } from '@/lib/social'

import type { EmailText } from './text'

export interface EmailEvent {
  name: string
  /** "Jan 19–21, 2027", or "Dates to be announced" */
  dates: string
  /** "Las Vegas Convention Center, Las Vegas, NV" */
  where: string
  datesConfirmed: boolean
  cancelled: boolean
  eventUrl: string
  websiteUrl: string | null
  /** null while the dates are to be announced (no calendar file yet). */
  icsUrl: string | null
  /** The event page has a guide (Events → Event guide). */
  hasGuide: boolean
}

/** Per-recipient context: text and links follow the recipient's site (US or Canada). */
export interface EmailLinks {
  /** Email text in the recipient's locale. */
  t: EmailText
  /** <html lang>: 'en-US', 'en-CA'. */
  lang: string
  /** Site origin, for images. */
  siteUrl: string
  /** The recipient's site home page ("https://…" or "https://…/ca"). */
  homeUrl: string
  unsubscribeUrl: string
  /** The privacy policy page on the recipient's site; null while it isn't published there. */
  privacyUrl?: string | null
  /** Attendees only. */
  myEventsUrl?: string | null
  /** Company postal address, one entry per line (Site settings). */
  postalAddress: string[]
  /** Social links that are set (Site settings). */
  social: SocialLink[]
}

export const BRAND = {
  navy: '#13233A',
  orange: '#E8590C',
  ink: '#1A252B',
  muted: '#56636B',
  line: '#D2D7D9',
  paper: '#F3F4F1',
  font: 'Archivo, Arial, Helvetica, sans-serif',
}

const s = {
  body: { backgroundColor: BRAND.paper, margin: 0, padding: '24px 0', fontFamily: BRAND.font },
  container: {
    backgroundColor: '#ffffff',
    maxWidth: 560,
    margin: '0 auto',
    borderRadius: 10,
    overflow: 'hidden' as const,
    border: `1px solid ${BRAND.line}`,
  },
  head: { padding: '20px 28px', borderBottom: `4px solid ${BRAND.orange}` },
  main: { padding: '24px 28px 8px' },
  h1: { fontSize: 24, lineHeight: '30px', color: BRAND.ink, margin: '0 0 12px', fontWeight: 800 },
  p: { fontSize: 15, lineHeight: '23px', color: BRAND.ink, margin: '0 0 14px' },
  card: {
    border: `1px solid ${BRAND.line}`,
    borderRadius: 8,
    padding: '16px 18px',
    margin: '6px 0 18px',
    backgroundColor: BRAND.paper,
  },
  cardName: {
    fontSize: 18,
    lineHeight: '24px',
    fontWeight: 800,
    color: BRAND.navy,
    margin: '0 0 6px',
  },
  cardLine: { fontSize: 14.5, lineHeight: '21px', color: BRAND.ink, margin: 0 },
  note: { fontSize: 13.5, lineHeight: '20px', color: BRAND.muted, margin: '8px 0 0' },
  button: {
    backgroundColor: BRAND.navy,
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 700,
    borderRadius: 6,
    padding: '12px 18px',
    textDecoration: 'none',
  },
  links: { fontSize: 14, lineHeight: '22px', margin: '16px 0 4px', color: BRAND.ink },
  link: { color: BRAND.navy, textDecoration: 'underline' },
  foot: { padding: '4px 28px 24px' },
  small: { fontSize: 12, lineHeight: '18px', color: BRAND.muted, margin: '0 0 6px' },
}

export function EventCard({ event, t }: { event: EmailEvent; t: EmailText }) {
  return (
    <Section style={s.card}>
      <Text style={s.cardName}>
        <Link href={event.eventUrl} style={{ color: BRAND.navy, textDecoration: 'none' }}>
          {event.name}
        </Link>
      </Text>
      <Text style={s.cardLine}>
        {event.cancelled ? t('layout.cancelledWas', { dates: event.dates }) : event.dates}
      </Text>
      <Text style={s.cardLine}>{event.where}</Text>
      {!event.datesConfirmed && !event.cancelled ? (
        <Text style={s.note}>{t('layout.datesToConfirm')}</Text>
      ) : null}
    </Section>
  )
}

export function EventActions({ event, links }: { event: EmailEvent; links: EmailLinks }) {
  const { t } = links
  return (
    <>
      {event.websiteUrl && !event.cancelled ? (
        <Button href={event.websiteUrl} style={s.button}>
          {t('layout.officialSite')}
        </Button>
      ) : null}
      <Text style={s.links}>
        {event.cancelled || !event.icsUrl ? null : (
          <>
            <Link href={event.icsUrl} style={s.link}>
              {t('layout.addToCalendar')}
            </Link>
            {' · '}
          </>
        )}
        <Link href={event.eventUrl} style={s.link}>
          {t('layout.eventPage')}
        </Link>
        {links.myEventsUrl ? (
          <>
            {' · '}
            <Link href={links.myEventsUrl} style={s.link}>
              {t('layout.myEvents')}
            </Link>
          </>
        ) : null}
      </Text>
    </>
  )
}

export function EmailLayout({
  preview,
  links,
  reason,
  children,
}: {
  preview: string
  links: EmailLinks
  /** Why they get this email, shown above the unsubscribe link. */
  reason: string
  children: ReactNode
}) {
  const { t } = links
  return (
    <Html lang={links.lang}>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={s.body}>
        <Container style={s.container}>
          <Section style={s.head}>
            <Link href={links.homeUrl}>
              <Img
                src={`${links.siteUrl}/brand/logo-full.png`}
                alt={t('layout.logoAlt')}
                width="150"
                style={{ display: 'block' }}
              />
            </Link>
          </Section>
          <Section style={s.main}>{children}</Section>
          <Section style={{ padding: '0 28px' }}>
            <Hr style={{ borderColor: BRAND.line, margin: '16px 0' }} />
          </Section>
          <Section style={s.foot}>
            <Text style={s.small}>{reason}</Text>
            <Text style={s.small}>
              <Link href={links.unsubscribeUrl} style={{ color: BRAND.muted }}>
                {t('layout.unsubscribe')}
              </Link>
              {links.privacyUrl ? (
                <>
                  {' · '}
                  <Link href={links.privacyUrl} style={{ color: BRAND.muted }}>
                    {t('layout.privacy')}
                  </Link>
                </>
              ) : null}
              {' · '}
              {t('layout.brand')} ·{' '}
              <Link href={links.homeUrl} style={{ color: BRAND.muted }}>
                {links.homeUrl.replace(/^https?:\/\//, '')}
              </Link>
            </Text>
            {links.social.length ? (
              <Text style={s.small}>
                {links.social.map((l, i) => (
                  <Fragment key={l.network}>
                    {i ? ' · ' : null}
                    <Link href={l.url} style={{ color: BRAND.muted }}>
                      {l.label}
                    </Link>
                  </Fragment>
                ))}
              </Text>
            ) : null}
            {links.postalAddress.length ? (
              <Text style={s.small}>
                {links.postalAddress.map((line, i) => (
                  <Fragment key={i}>
                    {i ? <br /> : null}
                    {line}
                  </Fragment>
                ))}
              </Text>
            ) : null}
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export const styles = s
