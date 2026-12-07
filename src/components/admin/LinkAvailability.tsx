'use client'
/**
 * Under a picker (relationship) to an item with "Available in", and under a Home
 * quick link: warns when the picked (or inherited) item isn't on the site of the
 * locale being edited, so the site leaves it out there. On an item that is itself
 * not on that site nothing is shown (its links don't appear there anyway). Added to
 * the fields by src/plugins/link-availability; wording in src/lib/link-warning.
 *
 * - Pickers: reads each item's "Available in" through the REST API.
 * - Quick links (`mode="path"`): asks /api/link-check, which uses the homepage's rule.
 */
import { useConfig, useFieldPath, useFormFields, useLocale } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import { availableCountries } from '@/lib/availability'
import { linkWarning, nounOf } from '@/lib/link-warning'
import { countryOf } from '@/lib/locales'

import styles from './LinkAvailability.module.css'

type Ref = string | number

/** Ids in a relationship value: an id, an array of ids, or populated objects. */
function idsOf(value: unknown): Ref[] {
  const list = Array.isArray(value) ? value : value == null ? [] : [value]
  return list.flatMap((v): Ref[] => {
    if (typeof v === 'string' || typeof v === 'number') return [v]
    if (v && typeof v === 'object') {
      const o = v as { id?: Ref; value?: Ref | { id?: Ref } }
      if (o.value && typeof o.value === 'object' && o.value.id != null) return [o.value.id]
      if (typeof o.value === 'string' || typeof o.value === 'number') return [o.value]
      if (o.id != null) return [o.id]
    }
    return []
  })
}

export function LinkAvailability({
  relationTo,
  mode = 'relationship',
  hero = false,
}: {
  relationTo?: string
  mode?: 'relationship' | 'path'
  hero?: boolean
}) {
  const path = useFieldPath()
  const locale = useLocale()?.code ?? ''
  const { config } = useConfig()
  const api = `${config.serverURL ?? ''}${config.routes.api}`
  const value = useFormFields(([fields]) => fields[path]?.value)
  // The item being edited: only warn about links on a site it is shown on.
  const ownAvailability = useFormFields(([fields]) => fields.availableIn?.value)
  const country = countryOf(locale)
  const onThisSite =
    ownAvailability === undefined || availableCountries(ownAvailability).includes(country)

  const key = mode === 'path' ? String(value ?? '') : JSON.stringify(idsOf(value))
  const [warnings, setWarnings] = useState<{ key: string; list: string[] }>({ key: '', list: [] })

  useEffect(() => {
    if (!locale || !onThisSite) return
    let live = true
    const t = setTimeout(async () => {
      const list: string[] = []
      try {
        if (mode === 'path') {
          if (key.startsWith('/')) {
            const q = new URLSearchParams({ path: key, site: locale })
            const r = await fetch(`${api}/link-check?${q}`, { credentials: 'include' })
            const j = (await r.json()) as {
              ok?: boolean
              title?: string
              noun?: string
              noPage?: boolean
              missing?: boolean
            }
            if (j.ok === false && j.title) {
              list.push(
                linkWarning({
                  title: j.title,
                  noun: j.noun ?? 'item',
                  locale,
                  noPage: j.noPage,
                  missing: j.missing,
                }),
              )
            }
          }
        } else if (relationTo) {
          const ids: Ref[] = JSON.parse(key)
          if (ids.length) {
            const collection = config.collections.find((c) => c.slug === relationTo)
            const titleField = collection?.admin?.useAsTitle ?? 'id'
            const noun = nounOf(collection?.labels?.singular, relationTo)
            const q = new URLSearchParams({ depth: '0', limit: '0', pagination: 'false' })
            q.set('locale', locale)
            q.set('draft', 'true')
            ids.forEach((id, i) => q.set(`where[id][in][${i}]`, String(id)))
            q.set('select[availableIn]', 'true')
            q.set(`select[${titleField}]`, 'true')
            const r = await fetch(`${api}/${relationTo}?${q}`, { credentials: 'include' })
            const j = (await r.json()) as { docs?: Record<string, unknown>[] }
            for (const id of ids) {
              const d = j.docs?.find((x) => String(x.id) === String(id))
              if (!d || availableCountries(d.availableIn).includes(country)) continue
              list.push(linkWarning({ title: String(d[titleField] ?? id), noun, locale, hero }))
            }
          }
        }
      } catch {
        // No warning when the check can't run; the sidebar helper still lists links.
      }
      if (live) setWarnings({ key: `${locale}|${key}`, list })
    }, 300)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [api, config.collections, country, hero, key, locale, mode, onThisSite, relationTo])

  if (!onThisSite || warnings.key !== `${locale}|${key}` || !warnings.list.length) return null
  return (
    <ul className={styles.warnings} role="status">
      {warnings.list.map((w) => (
        <li key={w}>{w}</li>
      ))}
    </ul>
  )
}
