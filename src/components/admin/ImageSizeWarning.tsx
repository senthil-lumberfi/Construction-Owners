'use client'

/**
 * Media edit screen: a warning (not an error) when an uploaded image is under
 * 1200 px wide, since it will look soft in the gallery and lightbox. Width is
 * known once the file has been saved, so the note appears after the first save.
 */
import { useFormFields } from '@payloadcms/ui'

export const MIN_IMAGE_WIDTH = 1200

export function ImageSizeWarning() {
  const width = useFormFields(([fields]) => fields.width?.value) as number | undefined
  const mimeType = useFormFields(([fields]) => fields.mimeType?.value) as string | undefined

  if (!width || !mimeType?.startsWith('image/') || mimeType === 'image/svg+xml') return null
  if (width >= MIN_IMAGE_WIDTH) return null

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
      <strong>This image is only {width} px wide.</strong> Gallery photos should be at least
      1600×1200 px (1200 px wide at the very least), or they’ll look blurry when enlarged. You can
      keep it, or upload a larger version.
    </div>
  )
}
