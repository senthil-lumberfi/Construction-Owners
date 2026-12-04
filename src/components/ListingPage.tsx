/**
 * Shared layout for segment, state, city, month and guide pages (design `landing`):
 * breadcrumb, H1, intro, the list, and the banner spot after it.
 */
import type { ReactNode } from 'react'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { JsonLd, breadcrumbJsonLd } from '@/components/JsonLd'
import { BannerSpot } from '@/components/banners/BannerSpot'
import { siteUrl } from '@/lib/site-url'
import { Section } from '@/components/Section'
import { hasContent } from '@/lib/hasContent'

export async function ListingPage({
  crumb,
  title,
  intro,
  path,
  children,
}: {
  /** Second breadcrumb ("Segments", "Guides"…), after "Explore". */
  crumb: string
  title: string
  intro: string
  /** Public path of this page, for the BreadcrumbList structured data. */
  path: string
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
      {children}
      <BannerSpot />
    </div>
  )
}
