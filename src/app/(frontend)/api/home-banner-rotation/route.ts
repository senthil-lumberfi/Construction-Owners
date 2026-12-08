/**
 * What the US homepage banner spot can show, per shape (`wide`: computers and tablets,
 * `narrow`: phones): the live Home banners, or the site-wide banners when Home settings
 * allows the fallback and no Home banner fits. Kept for pages loaded before the
 * per-site lists (/api/home-banner-rotation/<locale>), which the spots now use. Cached;
 * refreshed when content changes (revalidateSite) and at least hourly, so start and end
 * dates take effect without a save.
 */
import { getHomeSpotBanners } from '@/lib/data'
import { DEFAULT_LOCALE } from '@/lib/locales'

export const revalidate = 3600

export async function GET() {
  return Response.json(await getHomeSpotBanners(DEFAULT_LOCALE))
}
