'use client'

import { useLocale } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState, useSyncExternalStore } from 'react'

import { COUNTRIES, countryOf } from '@/lib/locales'

import styles from './CountryListToggle.module.css'

/**
 * Above lists with "Available in": the list shows only the items available on the
 * chosen locale's site (src/plugins/admin-locale-lists). "Show all countries" turns
 * that off for this list; it's remembered on this browser (cookie) until turned off.
 */
const noop = () => () => {}

export function CountryListToggle({ cookie }: { cookie: string }) {
  const router = useRouter()
  const locale = useLocale()
  // The cookie isn't readable while rendering on the server: off there, then the browser's.
  const saved = useSyncExternalStore(
    noop,
    () => document.cookie.split(/;\s*/).includes(`${cookie}=1`),
    () => false,
  )
  // Per list (the cookie names it), in case the component stays mounted between lists.
  const [changed, setChanged] = useState<{ cookie: string; on: boolean } | null>(null)
  const all = changed?.cookie === cookie ? changed.on : saved
  const country = COUNTRIES.find((c) => c.code === countryOf(locale?.code))?.label ?? ''

  return (
    <div className={styles.bar}>
      <span className={styles.note}>
        {all ? 'Showing items from all countries.' : `Showing items available in ${country}.`}
      </span>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={all}
          onChange={(e) => {
            const on = e.target.checked
            setChanged({ cookie, on })
            document.cookie = on
              ? `${cookie}=1; path=/; max-age=31536000; samesite=lax`
              : `${cookie}=; path=/; max-age=0; samesite=lax`
            router.refresh()
          }}
        />
        Show all countries
      </label>
    </div>
  )
}
