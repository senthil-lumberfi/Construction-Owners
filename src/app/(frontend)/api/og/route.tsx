/**
 * Link-preview card for pages without an uploaded SEO image (src/lib/og-card):
 * /api/og?t=<title>&s=<signature>[&locale=ca]. Only signed titles are drawn.
 */
import { ImageResponse } from 'next/og'

import { localeOfRequest } from '@/lib/locales'
import { ogText } from '@/lib/messages'
import { OG_SIZE, OgCard, verifyOgTitle } from '@/lib/og-card'

export function GET(req: Request) {
  const params = new URL(req.url).searchParams
  const locale = localeOfRequest(req)
  const title = params.get('t') ?? ''
  if (!verifyOgTitle(locale, title, params.get('s'))) {
    return new Response('Not found', { status: 404 })
  }
  const t = ogText(locale)
  return new ImageResponse(
    <OgCard
      title={title}
      top={t('brandTop')}
      bottom={t('brandBottom')}
      tag={locale === 'ca' ? t('canadaTag') : null}
    />,
    {
      ...OG_SIZE,
      // The URL is signed per title, so its image never changes.
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=31536000, immutable' },
    },
  )
}
