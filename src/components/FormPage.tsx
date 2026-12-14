/**
 * The HubSpot form pages (/submit-event, /media-partner and their /ca versions):
 * breadcrumbs, heading, intro and the form (src/lib/form-pages.ts). Server component.
 */
import type { Metadata } from 'next'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { HubSpotEmbedForm } from '@/components/HubSpotEmbedForm'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { getPageSeo, getSiteSettings } from '@/lib/data'
import { FORM_PAGE_PATHS, type FormPageKey } from '@/lib/form-pages'
import { pageKey } from '@/lib/indexable'
import type { Locale } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { resolveSeo } from '@/lib/seo'

/** Title: Page SEO entry for the route, else the page heading; description: the intro. */
export async function formPageMetadata(locale: Locale, key: FormPageKey): Promise<Metadata> {
  const [page, site] = await Promise.all([
    // Page SEO is keyed by the US path.
    getPageSeo(locale, FORM_PAGE_PATHS[key]),
    getSiteSettings(locale),
  ])
  const content = site.formPages[key]
  return resolveSeo(page?.seo, {
    locale,
    title: page?.title || content.heading,
    description: content.intro,
    path: routesFor(locale)[key](),
    key: pageKey[key],
  })
}

export async function FormPage({ locale, page }: { locale: Locale; page: FormPageKey }) {
  const content = (await getSiteSettings(locale)).formPages[page]
  return (
    <div className="wrap form-page">
      <div className="page-h">
        <Breadcrumbs crumbs={getBreadcrumbs(page, undefined, locale)} />
        <h1 className="display">{content.heading}</h1>
        {content.intro ? <p>{content.intro}</p> : null}
      </div>
      <div className="form-card">
        <HubSpotEmbedForm form={content.form} contactEmail={content.contactEmail} />
      </div>
    </div>
  )
}
