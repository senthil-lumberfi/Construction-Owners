/**
 * The homepage banner spot (Homepage → Home banners, falling back to a site-wide banner
 * when Home settings allows it). Like BannerSpot, the pick happens in the browser; the
 * server only decides whether the spot exists on computers and on phones.
 */
import { getHomeSpotBanners } from '@/lib/data'

import { BannerSpotClient } from './BannerSpotClient'

export async function HomeBannerSpot() {
  const { wide, narrow } = await getHomeSpotBanners()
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
