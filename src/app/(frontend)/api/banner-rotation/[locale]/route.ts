/**
 * One site's live banners (available in its country, in its locale's wording) for
 * the banner spots: /api/banner-rotation/us, /api/banner-rotation/ca. Cached per
 * locale like /api/banner-rotation (the US list, kept for older pages).
 */
import { getLiveBanners } from '@/lib/data'
import { LOCALE_CODES, isLocale } from '@/lib/locales'

export const revalidate = 3600
export const dynamicParams = false

export function generateStaticParams() {
  return LOCALE_CODES.map((locale) => ({ locale }))
}

export async function GET(_req: Request, ctx: RouteContext<'/api/banner-rotation/[locale]'>) {
  const { locale } = await ctx.params
  if (!isLocale(locale)) return Response.json({ banners: [] }, { status: 404 })
  return Response.json({ banners: await getLiveBanners(locale) })
}
