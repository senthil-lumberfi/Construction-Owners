/** Home sections below the hero and Featured events (design `renderHome`). */
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { CSSProperties, ReactNode } from 'react'

import { PartnerChip } from '@/components/Chip'
import { SegmentIcon } from '@/components/icons'
import { Poster } from '@/components/Poster'
import { shortRange, whenText } from '@/lib/dates'
import { isPartner, place } from '@/lib/format'
import { useLang, useRoutes } from '@/lib/use-routes'
import { longestWordEm } from '@/lib/word-width'
import type { Event, Guide, MonthCount, Region, Segment, WithCount } from '@/lib/types'
import { cn } from '@/lib/utils'
import { hasContent, joinParts } from '@/lib/hasContent'

function Section({
  title,
  sub,
  link,
  children,
}: {
  title: string
  sub?: string
  link?: { href: string; label: string }
  children: ReactNode
}) {
  return (
    <section className="blk">
      <div className="sec-h">
        <div>
          <h2 className="display">{title}</h2>
          {hasContent(sub) ? <p>{sub}</p> : null}
        </div>
        {link ? (
          <Link className="link" href={link.href}>
            {link.label}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  )
}

export function Top10({ guide, title, sub }: { guide: Guide | null; title: string; sub: string }) {
  const t = useTranslations('home')
  const routes = useRoutes()
  const lang = useLang()
  if (!guide || !guide.items.length) return null
  return (
    <Section
      title={title}
      sub={sub}
      link={{ href: routes.guide(guide.slug), label: t('top10Link') }}
    >
      <div className="scroller">
        {guide.items.slice(0, 10).map(({ event: e }, i) => (
          <Link key={e.id} href={routes.event(e.slug)}>
            <div className="rank">{i + 1}</div>
            <Poster event={e} variant="tile" badge={isPartner(e) ? 'mp' : null} />
            <h3>{e.name}</h3>
            <p>
              {joinParts([whenText(e, (d) => shortRange(d, lang)), e.city?.name ?? e.region?.name])}
            </p>
          </Link>
        ))}
      </div>
    </Section>
  )
}

export function SegmentsSection({
  segments,
  title,
  sub,
}: {
  segments: WithCount<Segment>[]
  title: string
  sub: string
}) {
  const t = useTranslations('home')
  const routes = useRoutes()
  // Only segments ticked "Show on homepage"; one with no published events yet would lead to an empty page.
  const shown = segments.filter(({ item, count }) => item.showOnHomepage && count > 0)
  if (!shown.length) return null
  return (
    <Section title={title} sub={sub} link={{ href: routes.events(), label: t('segmentsLink') }}>
      <div className="seg-grid">
        {shown.map(({ item: s, count }) => (
          <Link key={s.id} className="seg-card" href={routes.segment(s.slug)}>
            <span
              className={cn('ic', s.lightBackground && 'light')}
              style={{ '--seg': s.color } as CSSProperties}
            >
              <SegmentIcon name={s.icon} />
            </span>
            <span>
              <b>{s.label}</b>
              <small>{t('segmentCount', { count })}</small>
            </span>
          </Link>
        ))}
      </div>
    </Section>
  )
}

export function UpcomingSection({
  events,
  title,
  sub,
}: {
  events: Event[]
  title: string
  sub: string
}) {
  const t = useTranslations('home')
  const routes = useRoutes()
  const lang = useLang()
  if (!events.length) return null
  return (
    <Section title={title} sub={sub} link={{ href: routes.events(), label: t('upcomingLink') }}>
      <div className="up-grid">
        {events.map((e) => (
          <Link key={e.id} className="up-card" href={routes.event(e.slug)}>
            <Poster event={e} variant="mini" />
            <span>
              <b>{e.name}</b>
              <small>{joinParts([whenText(e, (d) => shortRange(d, lang)), place(e)])}</small>
              {isPartner(e) ? (
                <div style={{ marginTop: 6 }}>
                  <PartnerChip />
                </div>
              ) : null}
            </span>
          </Link>
        ))}
      </div>
    </Section>
  )
}

export function StatesSection({
  regions,
  title,
  sub,
}: {
  regions: WithCount<Region>[]
  title: string
  sub: string
}) {
  const routes = useRoutes()
  if (!regions.length) return null
  return (
    <Section title={title} sub={sub}>
      {/* The longest word shown sets the narrowest card, so names never break in a word. */}
      <div
        className="st-grid"
        style={
          {
            '--st-word': longestWordEm(regions.map(({ item }) => item.name)).toFixed(2),
          } as CSSProperties
        }
      >
        {regions.map(({ item: r, count }) => (
          <Link key={r.id} className="st" href={routes.region(r.slug)}>
            <span className="ab">{r.code}</span>
            <span className="nm">{r.name}</span>
            <span className="n">{count}</span>
          </Link>
        ))}
      </div>
    </Section>
  )
}

export function MonthsSection({ months, title }: { months: MonthCount[]; title: string }) {
  const t = useTranslations('home')
  const routes = useRoutes()
  if (!months.length) return null
  return (
    <Section title={title} link={{ href: routes.calendar(), label: t('monthsLink') }}>
      <div className="months">
        {months.map((m) => (
          <Link key={m.index} href={routes.month(m.slug)}>
            {m.short}
            <span>{m.count}</span>
          </Link>
        ))}
      </div>
    </Section>
  )
}
