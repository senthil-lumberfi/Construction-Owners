import 'server-only'

/**
 * Generated link-preview images (spec Phase 4). Pages without an uploaded SEO image
 * share a card with their own title, in their site's language: /api/og?locale=ca&t=…
 * The title is signed so the endpoint only draws titles the site itself asked for.
 * The event image (events/[slug]/opengraph-image) uses the same brand header.
 */
import { createHmac, timingSafeEqual } from 'crypto'

import { DEFAULT_LOCALE, type Locale } from './locales'

export const OG_SIZE = { width: 1200, height: 630 }
export const OG_BRAND = '#EC693B'
export const OG_NAVY = '#13233A'
const MAX_TITLE = 120

function secret(): string {
  const s = process.env.PAYLOAD_SECRET
  if (!s) throw new Error('PAYLOAD_SECRET is not set')
  return s
}

const sign = (locale: Locale, title: string) =>
  createHmac('sha256', secret()).update(`og:${locale}:${title}`).digest('base64url').slice(0, 22)

/** Site path of the preview card for `title` on `locale`'s site. */
export function ogCardPath(locale: Locale, title: string): string {
  const t = title.trim().slice(0, MAX_TITLE)
  const q = new URLSearchParams({ t, s: sign(locale, t) })
  if (locale !== DEFAULT_LOCALE) q.set('locale', locale)
  return `/api/og?${q}`
}

export function verifyOgTitle(locale: Locale, title: string, sig: string | null): boolean {
  if (!sig || !title || title.length > MAX_TITLE) return false
  const a = Buffer.from(sign(locale, title))
  const b = Buffer.from(sig)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** The logo mark and "Construction Owners / Events 2027", in `ink`. */
export function OgBrand({ top, bottom }: { top: string; bottom: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 12,
          background: OG_BRAND,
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
        <span>{top}</span>
        <span style={{ opacity: 0.85, fontWeight: 600 }}>{bottom}</span>
      </div>
    </div>
  )
}

/** The generic card: brand, an optional country tag and the page title. */
export function OgCard({
  title,
  top,
  bottom,
  tag,
}: {
  title: string
  top: string
  bottom: string
  tag?: string | null
}) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        background: OG_NAVY,
        color: '#ffffff',
        padding: '64px 72px 64px 96px',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 24,
          background: OG_BRAND,
          display: 'flex',
        }}
      />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <OgBrand top={top} bottom={bottom} />
        {tag ? (
          <div
            style={{
              display: 'flex',
              fontSize: 26,
              fontWeight: 700,
              padding: '8px 20px',
              borderRadius: 999,
              border: '2px solid rgba(255,255,255,0.6)',
            }}
          >
            {tag}
          </div>
        ) : null}
      </div>
      <div
        style={{
          display: 'flex',
          fontSize: title.length > 60 ? 64 : 80,
          fontWeight: 800,
          lineHeight: 1.05,
          letterSpacing: -1,
          maxWidth: 1000,
        }}
      >
        {title}
      </div>
    </div>
  )
}
