'use client'
/**
 * Under each localized field when editing Canada (any non-default locale):
 * "Inherited from US" while the value is the US one (saved empty, follows US edits),
 * or "Edited for Canada" with "Reset to US" once it differs. Rules shared with the
 * save hook: src/lib/locale-inherit.ts; added to fields by src/plugins/locale-inheritance.
 */
import {
  useConfig,
  useDocumentInfo,
  useFieldPath,
  useForm,
  useFormFields,
  useLocale,
} from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import { availableCountries } from '@/lib/availability'
import {
  inheritsValue,
  rowState,
  rowsFromState,
  sameLocaleValue,
  valueAtPath,
} from '@/lib/locale-inherit'
import { COUNTRIES, DEFAULT_LOCALE, countryOf } from '@/lib/locales'

import styles from './LocaleInherit.module.css'

type Doc = Record<string, unknown>

/** The document in the default locale, without fallback, once per URL. */
const defaults = new Map<string, Promise<Doc | null>>()
function loadDefault(url: string): Promise<Doc | null> {
  let p = defaults.get(url)
  if (!p) {
    p = fetch(url, { credentials: 'include' })
      .then((r) => (r.ok ? (r.json() as Promise<Doc>) : null))
      .catch(() => null)
    defaults.set(url, p)
  }
  return p
}

const shortOf = (code: string) => COUNTRIES.find((c) => c.code === code)?.short ?? code
const isEmpty = (kind: string, v: unknown) =>
  inheritsValue(kind, v) || (Array.isArray(v) && v.length === 0)

export function LocaleInherit({
  kind = 'text',
  defaultValue,
  path: pathProp,
}: {
  kind?: string
  defaultValue?: unknown
  path?: string
}) {
  const pathFromContext = useFieldPath()
  const path = pathProp || pathFromContext
  const locale = useLocale()
  const { config } = useConfig()
  const { id, collectionSlug, globalSlug, lastUpdateTime } = useDocumentInfo()
  const { dispatchFields, setModified, addFieldRow, removeFieldRow } = useForm()

  const other = Boolean(locale?.code) && locale.code !== DEFAULT_LOCALE
  const query = `locale=${DEFAULT_LOCALE}&fallback-locale=none&depth=0&draft=true`
  const url = !other
    ? null
    : collectionSlug && id
      ? `${config.routes.api}/${collectionSlug}/${id}?${query}`
      : globalSlug
        ? `${config.routes.api}/globals/${globalSlug}?${query}`
        : null

  const [base, setBase] = useState<{ url: string; doc: Doc | null } | null>(null)
  useEffect(() => {
    if (!url) return
    let live = true
    loadDefault(`${url}&v=${lastUpdateTime ?? ''}`).then((doc) => {
      if (live) setBase({ url, doc })
    })
    return () => {
      live = false
    }
  }, [url, lastUpdateTime])

  // Arrays live in form state as flat rows; rebuild them to compare.
  const current = useFormFields(([fields]) =>
    kind === 'array' ? JSON.stringify(rowsFromState(fields, path)) : fields[path]?.value,
  )
  const rowCount = useFormFields(([fields]) =>
    kind === 'array' ? (fields[path]?.rows?.length ?? 0) : 0,
  )
  const availableIn = useFormFields(([fields]) => fields.availableIn?.value)

  if (!other || !path || !base || base.url !== url || !base.doc) return null
  // Items not shown on the US site keep their own text; nothing is inherited.
  if (
    availableIn !== undefined &&
    !availableCountries(availableIn).includes(countryOf(DEFAULT_LOCALE))
  )
    return null

  const value = kind === 'array' ? JSON.parse(current as string) : current
  const us = valueAtPath(base.doc, path)
  if (isEmpty(kind, us) && isEmpty(kind, value)) return null

  // Payload renders a checkbox's afterInput inside its small box: see the CSS.
  const wrapClass = kind === 'checkbox' ? `${styles.wrap} ${styles.checkbox}` : styles.wrap
  const fromShort = shortOf(countryOf(DEFAULT_LOCALE))

  // Empty in Canada: the site shows the US value, so it's inherited, whatever the input shows.
  if (isEmpty(kind, value) && !Array.isArray(value)) {
    return (
      <div className={wrapClass}>
        <span className={`${styles.tag} ${styles.inherited}`}>Inherited from {fromShort}</span>
        {typeof us === 'string' && (
          <span className={styles.usValue}>
            {fromShort}: “{us.length > 120 ? `${us.slice(0, 117)}…` : us}”
          </span>
        )}
      </div>
    )
  }

  const wrap = wrapClass
  const here = shortOf(countryOf(locale.code))
  const from = fromShort

  if (sameLocaleValue(kind, value, us, defaultValue)) {
    return (
      <div className={wrap}>
        <span className={`${styles.tag} ${styles.inherited}`}>Inherited from {from}</span>
      </div>
    )
  }

  const reset = () => {
    if (kind === 'array') {
      for (let i = rowCount - 1; i >= 0; i--) removeFieldRow({ path, rowIndex: i })
      const rows = Array.isArray(us) ? (us as Doc[]) : []
      rows.forEach((row, i) =>
        addFieldRow({
          path,
          rowIndex: i,
          schemaPath: path.replace(/\.\d+(?=\.|$)/g, ''),
          subFieldState: rowState(row),
        }),
      )
      return
    }
    dispatchFields({ type: 'UPDATE', path, value: us ?? null })
    setModified(true)
  }

  return (
    <div className={wrap}>
      <span className={`${styles.tag} ${styles.edited}`}>Edited for {here}</span>
      <button type="button" className={styles.reset} onClick={reset}>
        Reset to {from}
      </button>
    </div>
  )
}
