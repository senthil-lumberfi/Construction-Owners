'use client'
/**
 * Sidebar helper under "Available in":
 * - Opens a single-country item in that country's locale (a Canada-only event opens
 *   in Canada, a US-only one in the US) when the address doesn't pick a locale.
 * - Says plainly when the locale being edited belongs to a country the item isn't
 *   available in (e.g. editing the Canada text of a US-only event).
 * - Warns when the item links to something that isn't available in the same country
 *   (e.g. a Canada event in a US-only segment). The site drops those links.
 */
import { useConfig, useDocumentInfo, useFormFields, useLocale } from '@payloadcms/ui'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

import { availableCountries, editorLocaleFor } from '@/lib/availability'
import { COUNTRIES, DEFAULT_LOCALE, countryOf, type Country } from '@/lib/locales'

import styles from './CountryHelper.module.css'

export interface LinkCheck {
  /** Form path; `*` matches array rows, e.g. `pinned.*.event`. */
  path: string
  collection: string
  /** What the link is called in the warning, e.g. "segment". */
  label: string
  titleField: string
}

interface Linked {
  id: string | number
  title: string
  availableIn: Country[]
}

/** Documents already opened in their own locale this session (by admin path). */
const switched = new Set<string>()

const countryLabel = (c: Country) => COUNTRIES.find((x) => x.code === c)?.label ?? c
const listOf = (cs: Country[]) => cs.map(countryLabel).join(' and ')

export function CountryHelper({ checks = [] }: { checks?: LinkCheck[] }) {
  const { config } = useConfig()
  // Same-origin API path: on a preview, serverURL may name another deployment.
  const api = config.routes.api
  const { id } = useDocumentInfo()
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  const availableIn = useFormFields(([f]) => f.availableIn?.value)
  const countries = useMemo(() => availableCountries(availableIn), [availableIn])

  // Ids per check, from the form (single values, hasMany arrays, array rows).
  const idsKey = useFormFields(([f]) =>
    JSON.stringify(
      checks.map((c) => {
        const re = new RegExp(`^${c.path.replace(/\./g, '\\.').replace(/\*/g, '\\d+')}$`)
        return Object.entries(f)
          .filter(([path]) => re.test(path))
          .flatMap(([, field]) => {
            const v = field?.value
            return (Array.isArray(v) ? v : [v]).filter(
              (x): x is string | number => typeof x === 'string' || typeof x === 'number',
            )
          })
      }),
    ),
  )

  // Open single-country items in their own locale. Payload remembers the last locale
  // used, so this runs once per item per admin session: switching back by hand sticks.
  useEffect(() => {
    if (!id || switched.has(pathname)) return
    switched.add(pathname)
    const target = editorLocaleFor(availableIn, locale.code)
    if (!target) return
    const next = new URLSearchParams(params.toString())
    next.set('locale', target)
    router.replace(`${pathname}?${next.toString()}`)
    // Run once per document open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const [linked, setLinked] = useState<Linked[][]>([])
  useEffect(() => {
    const ids: (string | number)[][] = JSON.parse(idsKey)
    if (!ids.some((l) => l.length)) return
    let live = true
    const t = setTimeout(async () => {
      const results = await Promise.all(
        checks.map(async (c, i) => {
          if (!ids[i].length) return []
          const q = new URLSearchParams({ depth: '0', limit: '0', pagination: 'false' })
          ids[i].forEach((v, k) => q.set(`where[id][in][${k}]`, String(v)))
          q.set('select[availableIn]', 'true')
          q.set(`select[${c.titleField}]`, 'true')
          try {
            const r = await fetch(`${api}/${c.collection}?${q}`, { credentials: 'include' })
            const json = (await r.json()) as { docs?: Record<string, unknown>[] }
            return (json.docs ?? []).map((d) => ({
              id: d.id as string | number,
              title: String(d[c.titleField] ?? d.id),
              availableIn: availableCountries(d.availableIn),
            }))
          } catch {
            return []
          }
        }),
      )
      if (live) setLinked(results)
    }, 300)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [idsKey, api, checks])

  const ids: (string | number)[][] = JSON.parse(idsKey)
  const warnings = checks.flatMap((c, i) =>
    (linked[i] ?? [])
      .filter((d) => ids[i]?.some((v) => String(v) === String(d.id)))
      .flatMap((d) => {
        const missing = countries.filter((c2) => !d.availableIn.includes(c2))
        return missing.length
          ? [
              `The ${c.label} “${d.title}” isn’t available in ${listOf(missing)}, so it won’t show or link on the ${listOf(missing)} site.`,
            ]
          : []
      }),
  )

  const single = countries.length === 1 ? countries[0] : null
  // Editing e.g. the Canada text of an item that isn't available in Canada: that text
  // shows nowhere until the country is ticked. (The US text is the fallback for empty
  // Canada fields, so it always matters.)
  const editing = countryOf(locale.code)
  const notHere = editing !== countryOf(DEFAULT_LOCALE) && !countries.includes(editing)
  return (
    <div className={styles.wrap}>
      {notHere ? (
        <p className={styles.notHere} role="status">
          <strong>Not available in {countryLabel(editing)}.</strong> Tick {countryLabel(editing)}{' '}
          under “Available in” to edit the {countryLabel(editing)} text. Until then it isn’t shown
          anywhere.
        </p>
      ) : null}
      <p className={styles.note}>
        {single
          ? `Shown on the ${countryLabel(single)} site only. You’re editing the ${
              locale.label && typeof locale.label === 'string' ? locale.label : locale.code
            } text.`
          : `Shown on the ${listOf(countries)} sites. ${countryLabel('ca')} fields follow the ${countryLabel('us')} text until edited for ${countryLabel('ca')}.`}
      </p>
      {warnings.length ? (
        <ul className={styles.warnings} role="status">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
