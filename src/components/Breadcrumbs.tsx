import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { JsonLd } from '@/components/JsonLd'
import { breadcrumbListJsonLd, type Crumb } from '@/lib/breadcrumbs'
import { siteUrl } from '@/lib/site-url'

/**
 * Breadcrumb trail above the page title (design `.crumbs`), plus the page's one
 * BreadcrumbList built from the same crumbs. Every crumb links except the last.
 * `structuredData={false}` for personal pages that aren't indexed (My events).
 */
export function Breadcrumbs({
  crumbs,
  structuredData = true,
}: {
  crumbs: Crumb[]
  structuredData?: boolean
}) {
  const t = useTranslations('common')
  if (crumbs.length < 2) return null
  const data = structuredData ? breadcrumbListJsonLd(crumbs, siteUrl()) : null
  const last = crumbs.length - 1
  return (
    <>
      {data ? <JsonLd data={data} /> : null}
      <nav className="crumbs" aria-label={t('breadcrumb')}>
        <ol>
          {crumbs.map((c, i) => (
            <li key={c.url} className={i > 0 && i < last ? 'mid' : undefined}>
              {i > 0 ? (
                <span className="sep" aria-hidden="true">
                  ›
                </span>
              ) : null}
              {i === last ? (
                <span aria-current="page" title={c.name}>
                  {c.name}
                </span>
              ) : (
                <Link href={c.url} title={c.name}>
                  {c.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  )
}
