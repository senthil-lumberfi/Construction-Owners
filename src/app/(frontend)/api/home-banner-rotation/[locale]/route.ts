/**
 * One site's homepage banner choices, per shape: /api/home-banner-rotation/us,
 * /api/home-banner-rotation/ca. The Home banners available in that country (in its
 * locale's wording), or that site's site-wide banners when Home settings allows the
 * fallback and no Home banner fits. Cached per locale like /api/banner-rotation/<locale>.
 */
import { getHomeSpotBanners } from '@/lib/data'
import { LOCALE_CODES, isLocale } from '@/lib/locales'

export const revalidate = 3600
export const dynamicParams = false

export function generateStaticParams() {
  return LOCALE_CODES.map((locale) => ({ locale }))
}

export async function GET(_req: Request, ctx: RouteContext<'/api/home-banner-rotation/[locale]'>) {
  const { locale } = await ctx.params
  if (!isLocale(locale)) return Response.json({ wide: [], narrow: [] }, { status: 404 })
  return Response.json(await getHomeSpotBanners(locale))
}
