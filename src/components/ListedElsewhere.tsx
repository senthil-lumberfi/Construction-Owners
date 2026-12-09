'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

import { isLocale, type Locale } from '@/lib/locales'
import { usePublicPathname } from '@/lib/use-public-pathname'

/**
 * On the 404: "This is listed on our Canada site" (or US site) with a link, when
 * the missing item has a page there. Asks /api/elsewhere after the page loads.
 */
export function ListedElsewhere() {
  const t = useTranslations('notFound')
  const pathname = usePublicPathname()
  const [found, setFound] = useState<{ path: string; url: string; locale: Locale } | null>(null)

  useEffect(() => {
    const ctrl = new AbortController()
    fetch(`/api/elsewhere?path=${encodeURIComponent(pathname)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<{ url?: string | null; locale?: string }>) : null))
      .then((j) => {
        if (j?.url && isLocale(j.locale)) setFound({ path: pathname, url: j.url, locale: j.locale })
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [pathname])

  // A result for an earlier path (client navigation) doesn't apply here.
  if (!found || found.path !== pathname) return null
  return (
    <p className="elsewhere">
      {t.rich(`elsewhere.${found.locale}`, {
        link: (chunks) => <a href={found.url}>{chunks}</a>,
      })}
    </p>
  )
}
