'use client'

/**
 * Media edit screen: a warning (not an error) when an uploaded image will look
 * poor in the gallery:
 * - under 1200 px wide (soft when enlarged), or
 * - a shape more than 5% away from the gallery aspect ratio set in SEO defaults
 *   (the tile crops it around the focal point).
 * Width and height are known once the file has been saved, so the note appears
 * after the first save.
 */
import { useFormFields } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import { DEFAULT_GALLERY_RATIO, type GalleryRatio, ratioValue } from '@/lib/gallery-layout'

export const MIN_IMAGE_WIDTH = 1200
/** How far (as a fraction) a photo's shape may differ from the gallery ratio. */
const RATIO_TOLERANCE = 0.05

export function ImageSizeWarning() {
  const width = useFormFields(([fields]) => fields.width?.value) as number | undefined
  const height = useFormFields(([fields]) => fields.height?.value) as number | undefined
  const mimeType = useFormFields(([fields]) => fields.mimeType?.value) as string | undefined
  const [ratio, setRatio] = useState<GalleryRatio>(DEFAULT_GALLERY_RATIO)

  useEffect(() => {
    let live = true
    fetch('/api/globals/site-settings?depth=0', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((s: { galleryAspectRatio?: GalleryRatio } | null) => {
        if (live && s?.galleryAspectRatio) setRatio(s.galleryAspectRatio)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])

  if (!width || !height || !mimeType?.startsWith('image/') || mimeType === 'image/svg+xml') {
    return null
  }

  const small = width < MIN_IMAGE_WIDTH
  const off = Math.abs(width / height / ratioValue(ratio) - 1) > RATIO_TOLERANCE
  if (!small && !off) return null

  return (
    <div
      role="status"
      style={{
        margin: '0 0 24px',
        padding: '12px 16px',
        borderRadius: 4,
        border: '1px solid var(--theme-warning-500)',
        background: 'var(--theme-warning-100)',
        color: 'var(--theme-warning-900)',
        fontSize: 14,
        lineHeight: 1.45,
      }}
    >
      {small ? (
        <p style={{ margin: 0 }}>
          <strong>This image is only {width} px wide.</strong> It will look blurry when enlarged.
        </p>
      ) : null}
      {off ? (
        <p style={{ margin: small ? '6px 0 0' : 0 }}>
          <strong>
            This image is {width}×{height} px, not {ratio}.
          </strong>{' '}
          Gallery tiles are {ratio} (set in SEO defaults), so the edges will be cropped. Set the
          focal point to keep the subject in view.
        </p>
      ) : null}
      <p style={{ margin: '6px 0 0' }}>
        Recommended: 3:2, at least 1800×1200 px. You can keep this image, or upload a better one.
      </p>
    </div>
  )
}
