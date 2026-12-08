/**
 * A fixed banner spot (Marketing → Banners). Pages are cached, so the pick happens in
 * the browser (BannerSpotClient); the server only decides whether the spot exists:
 * no live banner that fits it, no box at all.
 */
import { fitsSpot } from '@/lib/banners'
import { getLiveBanners } from '@/lib/data'
import type { Locale } from '@/lib/locales'
import type { SpotShape } from '@/lib/types'

import { BannerSpotClient } from './BannerSpotClient'

export async function BannerSpot({
  shape = 'wide',
  locale,
}: {
  /** 'narrow': the event sidebar. Full-width spots are 'wide'. */
  shape?: SpotShape
  locale: Locale
}) {
  const banners = await getLiveBanners(locale)
  const desktop = banners.some((b) => fitsSpot(b, shape))
  const phone = banners.some((b) => fitsSpot(b, 'narrow'))
  if (!desktop && !phone) return null
  return <BannerSpotClient source="site" shape={shape} desktop={desktop} phone={phone} />
}
