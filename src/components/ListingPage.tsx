/**
 * Shared layout for segment, state, city, month and guide pages (live site
 * `landing` / `renderGuide`): breadcrumb, H1, lead, the list, then related chips.
 */
import type { ReactNode } from 'react'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { Chip } from '@/components/Chip'

export interface RelatedLink {
  href: string
  label: string
}

export function ListingPage({
  crumb,
  title,
  lead,
  related,
  relatedTitle = 'Keep exploring',
  children,
}: {
  /** Second breadcrumb ("Segments", "Guides"…), after "Explore". */
  crumb: string
  title: string
  lead: string
  related?: RelatedLink[]
  relatedTitle?: string
  children: ReactNode
}) {
  return (
    <div className="wrap page">
      <Breadcrumbs items={[{ label: crumb }]} />
      <h1>{title}</h1>
      <p className="lead">{lead}</p>
      {children}
      {related?.length ? (
        <>
          <div className="sec-h" style={{ marginTop: 36 }}>
            <h2 style={{ fontSize: 20 }}>{relatedTitle}</h2>
          </div>
          <div className="related">
            {related.map((r) => (
              <Chip key={r.href} href={r.href}>
                {r.label}
              </Chip>
            ))}
          </div>
        </>
      ) : null}
    </div>
  )
}
