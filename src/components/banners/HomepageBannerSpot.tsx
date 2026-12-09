/**
 * The homepage banner spot (Home settings → Homepage banner, in the site's locale:
 * Canada can have its own mode and banner, and inherits each empty field from the US).
 * Hidden: nothing. Site-wide banners: the usual rotation of this site's banners
 * (BannerSpot). Custom banner: that banner, in the same reserved box as every spot,
 * while inside its dates; outside them, nothing or the rotation (its fallback). An
 * image ad without a mobile image leaves phones without the spot. The browser
 * re-checks the dates (./rotation.ts), so a cached page stops the banner at midnight.
 */
import { getHomepageSpot } from '@/lib/data'
import type { Locale } from '@/lib/locales'

import { BannerSpot } from './BannerSpot'
import { BannerSpotClient } from './BannerSpotClient'

export async function HomepageBannerSpot({ locale }: { locale: Locale }) {
  const spot = await getHomepageSpot(locale)
  if (spot.show === 'nothing') return null
  if (spot.show === 'site') return <BannerSpot locale={locale} />
  return <BannerSpotClient shape="wide" desktop phone={spot.phone} fixed={spot.fixed} />
}
