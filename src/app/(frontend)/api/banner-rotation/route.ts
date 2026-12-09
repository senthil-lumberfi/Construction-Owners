/**
 * The banners live today (active and inside their dates), for the banner spots: the
 * browser picks one per spot on every page load (src/components/banners). Cached;
 * refreshed when content changes (revalidateSite) and at least hourly, so start and
 * end dates take effect without a save. (Payload's own REST API owns /api/banners.)
 */
import { getLiveBanners } from '@/lib/data'
import { DEFAULT_LOCALE } from '@/lib/locales'

export const revalidate = 3600

export async function GET() {
  return Response.json({ banners: await getLiveBanners(DEFAULT_LOCALE) })
}
