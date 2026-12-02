import Link from 'next/link'
import { Fragment } from 'react'

export interface Crumb {
  label: string
  href?: string
}

/** "Explore / Segments" trail (live site `nav.crumb`). The first crumb is always Explore. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const all: Crumb[] = [{ label: 'Explore', href: '/' }, ...items]
  return (
    <nav className="crumb" aria-label="Breadcrumb">
      {all.map((c, i) => (
        <Fragment key={`${c.label}-${i}`}>
          {i > 0 ? ' / ' : null}
          {c.href ? <Link href={c.href}>{c.label}</Link> : c.label}
        </Fragment>
      ))}
    </nav>
  )
}
