/**
 * Event OG image (spec §8): the uploaded SEO or event image when there is one,
 * otherwise the poster design (segment color, month and days, name, city, logo).
 */
import { ImageResponse } from 'next/og'

import { SegmentIcon } from '@/components/icons'
import { shortName } from '@/lib/format'
import { getEventBySlug } from '@/lib/data'
import { posterDays, posterMonth } from '@/lib/dates'
import { isLocale, langOf, DEFAULT_LOCALE } from '@/lib/locales'

export const alt = 'Construction Owners Events 2027'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const revalidate = 3600

const BRAND = '#EC693B'
const NAVY = '#13233A'

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale: raw, slug } = await params
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE
  const e = await getEventBySlug(locale, slug)
  if (!e) {
    return new ImageResponse(
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: NAVY,
          color: '#fff',
          fontSize: 64,
          fontWeight: 800,
        }}
      >
        Construction Owners Events 2027
      </div>,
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
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 12,
            background: BRAND,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg viewBox="0 0 24 24" width={40} height={40} fill="#fff">
            <path d="M5 12.2a7 7 0 0 1 4.6-6.5V9h1.6V4.6a7 7 0 0 1 1.6 0V9h1.6V5.7A7 7 0 0 1 19 12.2v.6h1v1.8H4v-1.8h1z" />
            <path d="M5.2 16h13.6c.6 0 1 .5 1 1v1.4c0 1-.8 1.8-1.8 1.8h-2.6c-.8 0-1.5-.5-1.8-1.2l-.4-1h-2.4l-.4 1c-.3.7-1 1.2-1.8 1.2H6c-1 0-1.8-.8-1.8-1.8V17c0-.5.4-1 1-1z" />
          </svg>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            fontSize: 26,
            fontWeight: 700,
            lineHeight: 1.1,
          }}
        >
          <span>Construction Owners</span>
          <span style={{ opacity: 0.85, fontWeight: 600 }}>Events 2027</span>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 52, fontWeight: 700, letterSpacing: 1 }}>
          {posterMonth(e, langOf(locale))}
        </div>
        <div style={{ fontSize: 168, fontWeight: 800, lineHeight: 0.9, letterSpacing: -4 }}>
          {posterDays(e)}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 900 }}>
        <div style={{ fontSize: 56, fontWeight: 750, lineHeight: 1.08 }}>{shortName(e)}</div>
        <div style={{ display: 'flex', fontSize: 30, fontWeight: 600, opacity: 0.92 }}>
          {`${e.city.name}, ${e.region.code}${e.region.country === 'CA' ? ', Canada' : ''}`}
        </div>
      </div>
    </div>,
    size,
  )
}
