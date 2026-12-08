/**
 * The homepage banner spot (Home settings → Homepage banner). Hidden: nothing.
 * Site-wide banners: the usual rotation (BannerSpot). Custom banner: that banner, in the
 * same reserved box as every spot, while inside its dates; outside them, nothing or the
 * rotation (its fallback). An image ad without a mobile image leaves phones without the
 * spot. The browser re-checks the dates (./rotation.ts), so a cached page stops the
 * banner at midnight.
 */
import { getHomepageSpot } from '@/lib/data'

import { BannerSpot } from './BannerSpot'
import { BannerSpotClient } from './BannerSpotClient'

export async function HomepageBannerSpot() {
  const spot = await getHomepageSpot()
  if (spot.show === 'nothing') return null
  if (spot.show === 'site') return <BannerSpot />
  return <BannerSpotClient shape="wide" desktop phone={spot.phone} fixed={spot.fixed} />
}
