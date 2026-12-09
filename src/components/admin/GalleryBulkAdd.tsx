'use client'

/**
 * Event editor → Media hub → "Bulk add photos", above the Photo gallery.
 *
 * Pick or drop many photos. Each one is checked first (type, size, duplicates
 * already in this gallery), then uploaded one at a time: straight from the browser
 * to Vercel Blob (clientUploads), then saved as a Media item. Every saved photo is
 * appended as a gallery row in upload order (caption empty, Highlight off). Nothing
 * is kept on the event until the editor clicks Save, as with any other change.
 * Also shows the photo count and the photos that aren't 3:2 or are too small.
 */
import { toast, useConfig, useForm, useFormFields, useUploadHandlers } from '@payloadcms/ui'
import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react'

import {
  BEST_HEIGHT,
  BEST_WIDTH,
  MAX_BATCH,
  MAX_PHOTO_MB,
  defaultAlt,
  photoKey,
  photoType,
  photoWarning,
  rejectReason,
  storedPhotoKeys,
  uploadErrorMessage,
} from '@/lib/gallery-upload'

import styles from './GalleryBulkAdd.module.css'

const GALLERY = 'gallery'
const ACCEPT = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'

type Status = 'queued' | 'uploading' | 'saving' | 'done' | 'error' | 'skipped' | 'rejected'

interface Item {
  id: number
  file: File
  key: string
  status: Status
  /** 0–100; null while the file is on its way to Blob (no byte count there). */
  progress: number | null
  message?: string
}

interface MediaInfo {
  id: number
  filename?: string | null
  filesize?: number | null
  width?: number | null
  height?: number | null
}

const STATUS_TEXT: Record<Status, string> = {
  queued: 'Waiting',
  uploading: 'Uploading',
  saving: 'Saving',
  done: 'Added',
  error: 'Failed',
  skipped: 'Skipped',
  rejected: 'Not added',
}

export function GalleryBulkAdd() {
  const { config } = useConfig()
  const { addFieldRow, getDataByPath, setModified } = useForm()
  const { getUploadHandler } = useUploadHandlers()
  const eventName = useFormFields(([f]) => f.name?.value) as string | undefined
  // The gallery's photo ids, in row order, as one string (re-renders only on change).
  const idList = useFormFields(([f]) =>
    Object.keys(f)
      .flatMap((k) => {
        const m = /^gallery\.(\d+)\.image$/.exec(k)
        if (!m) return []
        const v = f[k]?.value as number | { id?: number } | null | undefined
        const id = typeof v === 'object' && v ? v.id : v
        return id ? [[Number(m[1]), id] as const] : []
      })
      .sort((a, b) => a[0] - b[0])
      .map(([, id]) => id)
      .join(','),
  ) as string

  const [items, setItems] = useState<Item[]>([])
  const itemsRef = useRef<Item[]>([])
  const nextId = useRef(1)
  const running = useRef(false)
  const [dragging, setDragging] = useState(false)
  const [summary, setSummary] = useState<string | null>(null)
  const [media, setMedia] = useState<MediaInfo[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  // Same-origin API path: on a preview, serverURL may name another deployment.
  const api = config.routes.api

  // Only photos still in the gallery (rows can be removed while a fetch is pending).
  const ids = new Set(idList ? idList.split(',').map(Number) : [])
  const inGallery = media.filter((m) => ids.has(m.id))

  const update = useCallback((next: Item[]) => {
    itemsRef.current = next
    setItems(next)
  }, [])
  const patch = useCallback(
    (id: number, change: Partial<Item>) =>
      update(itemsRef.current.map((i) => (i.id === id ? { ...i, ...change } : i))),
    [update],
  )

  // Name, size and dimensions of the photos already in the gallery.
  useEffect(() => {
    if (!idList) return
    let live = true
    const t = setTimeout(() => {
      const q = new URLSearchParams({ depth: '0', pagination: 'false', limit: '0' })
      q.set('where[id][in]', idList)
      for (const f of ['filename', 'filesize', 'width', 'height']) q.set(`select[${f}]`, 'true')
      fetch(`${api}/media?${q}`, { credentials: 'include' })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { docs?: MediaInfo[] } | null) => {
          if (live && j?.docs) setMedia(j.docs)
        })
        .catch(() => {})
    }, 300)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [idList, api])

  const uploadOne = useCallback(
    /** `n`: the gallery row this photo becomes (1-based), for its alt text. */
    async (item: Item, n: number) => {
      const alt = defaultAlt(eventName, n)
      const type = photoType(item.file.name, item.file.type)
      patch(item.id, { status: 'uploading', progress: null, message: undefined })
      try {
        // With clientUploads the file goes to Blob first; the Media request then
        // carries only a signed reference to it.
        let file: File | string = item.file
        const handler = getUploadHandler({ collectionSlug: 'media' })
        if (typeof handler === 'function') {
          let filename = item.file.name
          const clientUploadContext = await handler({
            file: item.file,
            updateFilename: (v: string) => {
              filename = v
            },
          })
          file = JSON.stringify({
            clientUploadContext,
            collectionSlug: 'media',
            filename,
            mimeType: type,
            size: item.file.size,
          })
          patch(item.id, { status: 'saving', progress: 90 })
        } else {
          patch(item.id, { progress: 0 })
        }
        const form = new FormData()
        form.append('_payload', JSON.stringify({ alt }))
        form.append('file', file)
        const doc = await postMedia(`${api}/media`, form, (pct) =>
          patch(item.id, { progress: typeof file === 'string' ? 90 : Math.min(95, pct) }),
        )
        addFieldRow({
          path: GALLERY,
          schemaPath: GALLERY,
          subFieldState: {
            image: { initialValue: null, value: doc.id, valid: true },
            caption: { initialValue: null, value: null, valid: true },
            highlight: { initialValue: false, value: false, valid: true },
          },
        })
        setModified(true)
        patch(item.id, { status: 'done', progress: 100, message: `Saved to Media as “${alt}”` })
        return true
      } catch (err) {
        patch(item.id, {
          status: 'error',
          progress: null,
          message: uploadErrorMessage(err),
        })
        return false
      }
    },
    [addFieldRow, api, eventName, getUploadHandler, patch, setModified],
  )

  // One file at a time, in the order they were picked, until none are waiting.
  const run = useCallback(async () => {
    if (running.current) return
    running.current = true
    setSummary(null)
    let added = 0
    // Rows added during the run reach the form state a moment later, so count them here.
    const rowsBefore = (getDataByPath(GALLERY) as unknown[] | undefined)?.length ?? 0
    let next: Item | undefined
    while ((next = itemsRef.current.find((i) => i.status === 'queued'))) {
      if (await uploadOne(next, rowsBefore + added + 1)) added++
    }
    running.current = false
    const failed = itemsRef.current.filter((i) => i.status === 'error').length
    const total = itemsRef.current.filter((i) => i.status === 'done').length
    if (total || failed) {
      const text =
        (total
          ? `${total} ${total === 1 ? 'photo' : 'photos'} added — click Save to keep them.`
          : '') + (failed ? ` ${failed} failed: use Retry below.` : '')
      setSummary(text.trim())
      if (added)
        toast.success(
          `${added} ${added === 1 ? 'photo' : 'photos'} added — click Save to keep them.`,
        )
      else if (failed)
        toast.error(`${failed} ${failed === 1 ? 'photo' : 'photos'} failed to upload.`)
    }
  }, [getDataByPath, uploadOne])

  const addFiles = useCallback(
    (files: File[]) => {
      if (!files.length) return
      const known = new Set(
        inGallery.flatMap((m) => storedPhotoKeys(m.filename ?? '', m.filesize ?? -1)),
      )
      for (const i of itemsRef.current) {
        if (['queued', 'uploading', 'saving', 'done'].includes(i.status)) known.add(i.key)
      }
      let accepted = 0
      const added: Item[] = files.map((file) => {
        const item: Item = {
          id: nextId.current++,
          file,
          key: photoKey(file.name, file.size),
          status: 'queued',
          progress: 0,
        }
        const reason = rejectReason(file)
        if (reason) return { ...item, status: 'rejected', progress: null, message: reason }
        if (known.has(item.key)) {
          return {
            ...item,
            status: 'skipped',
            progress: null,
            message: 'Already in this gallery (same file name and size).',
          }
        }
        if (accepted >= MAX_BATCH) {
          return {
            ...item,
            status: 'rejected',
            progress: null,
            message: `Over the ${MAX_BATCH}-photo limit for one batch. Add it in the next batch.`,
          }
        }
        accepted++
        known.add(item.key)
        return item
      })
      update([...itemsRef.current, ...added])
      void run()
    },
    [inGallery, run, update],
  )

  const retry = (ids: number[]) => {
    update(
      itemsRef.current.map((i) =>
        ids.includes(i.id) ? { ...i, status: 'queued', progress: 0, message: undefined } : i,
      ),
    )
    void run()
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    addFiles([...e.dataTransfer.files])
  }

  const busy = items.some((i) => ['queued', 'uploading', 'saving'].includes(i.status))
  const failed = items.filter((i) => i.status === 'error')
  const warnings = inGallery.flatMap((m) => {
    const w = photoWarning(m.width, m.height)
    return w ? [{ id: m.id, name: m.filename ?? `Media ${m.id}`, w }] : []
  })
  const count = ids.size

  return (
    <div className={styles.wrap}>
      <div
        className={styles.drop}
        data-dragging={dragging || undefined}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <button type="button" className={styles.button} onClick={() => inputRef.current?.click()}>
          Bulk add photos
        </button>
        <span className={styles.hint}>
          or drop photos here. JPG, PNG or WebP, up to {MAX_PHOTO_MB} MB each, {MAX_BATCH} per
          batch.
        </span>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT}
          hidden
          aria-label="Photos to add to the gallery"
          onChange={(e) => {
            addFiles([...(e.target.files ?? [])])
            e.target.value = ''
          }}
        />
      </div>

      <p className={styles.count}>
        {count} {count === 1 ? 'photo' : 'photos'} in the gallery
        {warnings.length ? (
          <>
            {' · '}
            <span className={styles.warnText}>
              {warnings.length} not ideal (best: 3:2, at least {BEST_WIDTH}×{BEST_HEIGHT})
            </span>
          </>
        ) : null}
      </p>
      {warnings.length ? (
        <details className={styles.warnings}>
          <summary>Show which photos</summary>
          <ul>
            {warnings.map((w) => (
              <li key={w.id}>
                {w.name}: {w.w}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <p className={styles.summary} role="status" aria-live="polite">
        {busy ? 'Uploading… Keep this page open.' : summary}
      </p>

      {items.length ? (
        <>
          <ul className={styles.list}>
            {items.map((i) => (
              <li key={i.id} className={styles.row} data-status={i.status}>
                <span className={styles.name} title={i.file.name}>
                  {i.file.name}
                </span>
                <span
                  className={styles.bar}
                  role="progressbar"
                  aria-label={`${i.file.name}: ${STATUS_TEXT[i.status]}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={i.progress ?? undefined}
                  data-indeterminate={
                    i.progress === null && i.status === 'uploading' ? '' : undefined
                  }
                >
                  <span style={{ width: `${i.progress ?? 0}%` }} />
                </span>
                <span className={styles.state}>
                  {i.status === 'done' ? '✓ ' : ''}
                  {STATUS_TEXT[i.status]}
                </span>
                {i.status === 'error' ? (
                  <button type="button" className={styles.retry} onClick={() => retry([i.id])}>
                    Retry
                  </button>
                ) : null}
                {i.message ? <span className={styles.message}>{i.message}</span> : null}
              </li>
            ))}
          </ul>
          <div className={styles.actions}>
            {failed.length > 1 ? (
              <button
                type="button"
                className={styles.retry}
                disabled={busy}
                onClick={() => retry(failed.map((i) => i.id))}
              >
                Retry all {failed.length} failed
              </button>
            ) : null}
            {!busy ? (
              <button
                type="button"
                className={styles.link}
                onClick={() => {
                  update(itemsRef.current.filter((i) => i.status === 'error'))
                  setSummary(null)
                }}
              >
                Clear finished
              </button>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  )
}

/** POSTs the Media form; resolves with the new document, or rejects with a message. */
function postMedia(
  url: string,
  body: FormData,
  onProgress: (pct: number) => void,
): Promise<{ id: number }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', url)
    xhr.withCredentials = true
    xhr.responseType = 'json'
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      const json = xhr.response as {
        doc?: { id: number }
        errors?: { message?: string }[]
        message?: string
      } | null
      if (xhr.status === 201 && json?.doc) return resolve(json.doc)
      if (xhr.status === 413) return reject(new Error('Too large for the server to accept.'))
      reject(
        new Error(json?.errors?.[0]?.message || json?.message || `Upload failed (${xhr.status}).`),
      )
    }
    xhr.onerror = () => reject(new Error('Upload failed: the connection dropped.'))
    xhr.send(body)
  })
}
