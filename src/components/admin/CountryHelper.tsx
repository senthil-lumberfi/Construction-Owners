'use client'
/**
 * Sidebar helper under "Available in":
 * - Opens a single-country item in that country's locale (a Canada-only event opens
 *   in Canada, a US-only one in the US) when the address doesn't pick a locale.
 * - Says plainly when the locale being edited belongs to a country the item isn't
 *   available in (e.g. editing the Canada text of a US-only event).
 * Links to items not available in the same country are warned about under each
 * picker instead (src/components/admin/LinkAvailability).
 */
import { useDocumentInfo, useFormFields, useLocale } from '@payloadcms/ui'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo } from 'react'

import { availableCountries, editorLocaleFor } from '@/lib/availability'
import { COUNTRIES, DEFAULT_LOCALE, countryOf, type Country } from '@/lib/locales'

import styles from './CountryHelper.module.css'

/** Documents already opened in their own locale this session (by admin path). */
const switched = new Set<string>()

const countryLabel = (c: Country) => COUNTRIES.find((x) => x.code === c)?.label ?? c
const listOf = (cs: Country[]) => cs.map(countryLabel).join(' and ')

export function CountryHelper() {
  const { id } = useDocumentInfo()
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  const availableIn = useFormFields(([f]) => f.availableIn?.value)
  const countries = useMemo(() => availableCountries(availableIn), [availableIn])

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
    </div>
  )
}
