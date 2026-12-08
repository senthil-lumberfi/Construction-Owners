/**
 * The homepage banner spot (Homepage → Home banners available on this site, falling
 * back to this site's site-wide banners when Home settings allows it). Like
 * BannerSpot, the pick happens in the browser; the server only decides whether the
 * spot exists on computers and on phones.
 */
import { getHomeSpotBanners } from '@/lib/data'
import type { Locale } from '@/lib/locales'

import { BannerSpotClient } from './BannerSpotClient'

export async function HomeBannerSpot({ locale }: { locale: Locale }) {
  const { wide, narrow } = await getHomeSpotBanners(locale)
  if (!wide.length && !narrow.length) return null
  return (
    <BannerSpotClient
      source="home"
      shape="wide"
      desktop={wide.length > 0}
      phone={narrow.length > 0}
    />
  )
}
