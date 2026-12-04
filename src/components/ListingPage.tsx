/**
 * Shared layout for segment, state, city, month and guide pages (design `landing`):
 * breadcrumb, H1, intro, the list, and the banner spot after it.
 */
import type { ReactNode } from 'react'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { BannerSpot } from '@/components/banners/BannerSpot'
import type { Crumb } from '@/lib/breadcrumbs'
import { Section } from '@/components/Section'
import { hasContent } from '@/lib/hasContent'

export async function ListingPage({
  crumbs,
  title,
  intro,
  children,
}: {
  /** From getBreadcrumbs() (src/lib/breadcrumbs.ts). */
  crumbs: Crumb[]
  title: string
  intro: string
  children: ReactNode
}) {
  return (
    <div className="wrap">
      <div className="page-h">
        <Breadcrumbs crumbs={crumbs} />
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
