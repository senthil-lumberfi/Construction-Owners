/**
 * Shared layout for segment, state, city, month and guide pages (design `landing`):
 * breadcrumb, H1, intro, the list, with banner spots below the heading and above the
 * footer (the page passes the mid-page spot into its list).
 */
import type { ReactNode } from 'react'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { JsonLd, breadcrumbJsonLd } from '@/components/JsonLd'
import { BannerSlot } from '@/components/BannerSlot'
import { siteUrl } from '@/lib/site-url'
import { Section } from '@/components/Section'
import { hasContent } from '@/lib/hasContent'
import type { BannerContext, BannerPage } from '@/lib/types'

export async function ListingPage({
  crumb,
  title,
  intro,
  path,
  banners,
  children,
}: {
  /** Second breadcrumb ("Segments", "Guides"…), after "Explore". */
  crumb: string
  title: string
  intro: string
  /** Public path of this page, for the BreadcrumbList structured data. */
  path: string
  /** Page type and ids for the banner spots. */
  banners: { page: BannerPage; context?: BannerContext }
  children: ReactNode
}) {
  return (
    <div className="wrap">
      <JsonLd
        data={breadcrumbJsonLd(
          [
            { name: 'Explore', path: '/' },
            { name: title, path },
          ],
          siteUrl(),
        )}
      />
      <div className="page-h">
        <Breadcrumbs items={[{ label: crumb }]} />
        <h1 className="display">{title}</h1>
        <Section show={hasContent(intro)}>
          <p>{intro}</p>
        </Section>
      </div>
      <BannerSlot {...banners} position="below-hero" />
      {children}
      <BannerSlot {...banners} position="above-footer" />
    </div>
  )
}
