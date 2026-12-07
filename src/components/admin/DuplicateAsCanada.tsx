'use client'
/**
 * Sidebar action on a saved event: "Duplicate as Canada event". Creates a Canada-only
 * draft from the US version (POST /api/events/:id/duplicate-canada) and opens it in
 * the Canada locale. For a Canada event with different dates or a different venue.
 */
import {
  Button,
  toast,
  useConfig,
  useDocumentInfo,
  useFormFields,
  useFormModified,
} from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { isAvailableIn } from '@/lib/availability'

import styles from './CountryHelper.module.css'

export function DuplicateAsCanada() {
  const { config } = useConfig()
  const { id } = useDocumentInfo()
  const router = useRouter()
  const modified = useFormModified()
  const availableIn = useFormFields(([f]) => f.availableIn?.value)
  const [busy, setBusy] = useState(false)

  // New events have nothing saved to copy; Canada-only events have no US version.
  if (!id || !isAvailableIn(availableIn, 'us')) return null

  const duplicate = async () => {
    setBusy(true)
    try {
      const r = await fetch(`${config.routes.api}/events/${id}/duplicate-canada`, {
        method: 'POST',
        credentials: 'include',
      })
      const json = (await r.json().catch(() => ({}))) as { id?: number; message?: string }
      if (!r.ok || !json.id)
        throw new Error(json.message || 'The Canada copy could not be created.')
      toast.success('Canada draft created. Opening it now.')
      router.push(`${config.routes.admin}/collections/events/${json.id}?locale=ca`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The Canada copy could not be created.')
      setBusy(false)
    }
  }

  return (
    <div className={styles.wrap}>
      <Button buttonStyle="secondary" size="small" disabled={busy || modified} onClick={duplicate}>
        {busy ? 'Creating…' : 'Duplicate as Canada event'}
      </Button>
      <p className={styles.note}>
        {modified
          ? 'Save your changes first: the copy uses the last saved version.'
          : 'For a Canada event with different dates or venue. Makes a Canada-only draft with this text (no RSVPs, subscribers or photo gallery).'}
      </p>
    </div>
  )
}
