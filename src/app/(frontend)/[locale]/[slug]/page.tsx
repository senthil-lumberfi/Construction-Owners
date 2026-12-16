import type { Metadata } from 'next'
import { RichText } from '@payloadcms/richtext-lexical/react'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { getSitePage, getSitePageSlugs } from '@/lib/data'
import { pageKey } from '@/lib/indexable'
import { isLocale } from '@/lib/locales'
import { redirectOrNotFound } from '@/lib/redirects'
import { routesFor } from '@/lib/routes'
import { resolveSeo } from '@/lib/seo'
import { siteLocale } from '@/lib/site-locale'
import { slugParams } from '@/lib/static-params'

export const revalidate = 3600
// Pages published in Payload render on first request, without a redeploy.
export const dynamicParams = true

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return []
  return slugParams(await getSitePageSlugs(params.locale))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await siteLocale(params)
  const page = await getSitePage(locale, (await params).slug)
  if (!page) return {}
  return resolveSeo(page.seo, {
    locale,
    title: page.title,
    path: routesFor(locale).page(page.slug),
    key: pageKey.sitePage(page.id),
  })
}

/**
 * A content page (Content → Pages), such as the privacy policy: title and rich text.
 * Any other one-part address with no published page here (a draft, a page not on this
 * site, a mistyped URL) follows a matching redirect or shows the site 404, as before.
 */
export default async function SitePageRoute({ params }: Props) {
  const locale = await siteLocale(params)
  const { slug } = await params
  const page = await getSitePage(locale, slug)
  if (!page) return redirectOrNotFound(routesFor(locale).page(encodeURIComponent(slug)), locale)
  return (
    <div className="wrap">
      <div className="page-h">
        <Breadcrumbs crumbs={getBreadcrumbs('page', page, locale)} />
        <h1 className="display">{page.title}</h1>
      </div>
      {page.body ? <RichText className="prose" data={page.body} /> : null}
    </div>
  )
}
