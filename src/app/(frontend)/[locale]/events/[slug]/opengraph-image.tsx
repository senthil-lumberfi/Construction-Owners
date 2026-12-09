/**
 * Event OG image (spec §8): the uploaded SEO or event image when there is one,
 * otherwise the poster design (segment color, month and days, name, city, logo), in
 * the site's language: the event's name and city on that site, its date format.
 */
import { ImageResponse } from 'next/og'

import { SegmentIcon } from '@/components/icons'
import { PLACE_TBA, shortName } from '@/lib/format'
import { getEventBySlug } from '@/lib/data'
import { isDated, posterDays, posterMonth } from '@/lib/dates'
import { isLocale, langOf, DEFAULT_LOCALE } from '@/lib/locales'
import { ogText } from '@/lib/messages'
import { OG_BRAND as BRAND, OG_NAVY as NAVY, OG_SIZE, OgBrand, OgCard } from '@/lib/og-card'

export const alt = 'Construction Owners Events 2027'
export const size = OG_SIZE
export const contentType = 'image/png'
export const revalidate = 3600

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale: raw, slug } = await params
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE
  const e = await getEventBySlug(locale, slug)
  const t = ogText(locale)
  if (!e) {
    return new ImageResponse(
      <OgCard
        title={`${t('brandTop')} ${t('brandBottom')}`}
        top={t('brandTop')}
        bottom={t('brandBottom')}
      />,
      size,
    )
  }

  const uploaded = e.seo?.image?.url ?? e.image?.url
  if (uploaded) {
    return new ImageResponse(
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={uploaded}
        alt=""
        width={1200}
        height={630}
        style={{ objectFit: 'cover', width: '100%', height: '100%' }}
      />,
      size,
    )
  }

  const light = e.segment.lightBackground
  // "Mississauga, ON", or the state alone while the city is to be announced.
  const where = e.city
    ? [e.city.name, e.region?.code].filter(Boolean).join(', ')
    : (e.region?.name ?? '')
  const ink = light ? NAVY : '#ffffff'
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        position: 'relative',
        background: e.segment.color,
        color: ink,
        padding: '64px 72px 56px 96px',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 24,
          background: light ? NAVY : BRAND,
          display: 'flex',
        }}
      />
      <div
        style={{
          position: 'absolute',
          right: -90,
          bottom: -110,
          width: 560,
          height: 560,
          opacity: 0.17,
          display: 'flex',
          color: ink,
        }}
      >
        <SegmentIcon name={e.segment.icon} width={560} height={560} />
      </div>
      <OgBrand top={t('brandTop')} bottom={t('brandBottom')} />
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 52, fontWeight: 700, letterSpacing: 1 }}>
          {isDated(e) ? posterMonth(e, langOf(locale)) : 'Dates'}
        </div>
        <div style={{ fontSize: 168, fontWeight: 800, lineHeight: 0.9, letterSpacing: -4 }}>
          {isDated(e) ? posterDays(e) : 'TBA'}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 900 }}>
        <div style={{ fontSize: 56, fontWeight: 750, lineHeight: 1.08 }}>{shortName(e)}</div>
        <div style={{ display: 'flex', fontSize: 30, fontWeight: 600, opacity: 0.92 }}>
          {where
            ? e.region?.country === 'CA'
              ? t('inCanada', { place: where })
              : where
            : PLACE_TBA}
        </div>
      </div>
    </div>,
    size,
  )
}
