'use client'

import type { DefaultCellComponentProps } from 'payload'
import { DefaultCell } from '@payloadcms/ui'

/**
 * Text columns of admin lists in Canada (the title, slug…): a value Canada leaves empty
 * shows the US one
 * (filled in by src/plugins/admin-locale-lists), with a small "(US text)" hint.
 */
export function InheritedTitleCell(props: DefaultCellComponentProps) {
  const filled = (props.rowData as { _fromUs?: unknown } | undefined)?._fromUs
  const fromUs = Array.isArray(filled) && 'name' in props.field && filled.includes(props.field.name)
  return (
    <>
      <DefaultCell {...props} />
      {fromUs ? (
        <span
          title="Canada uses the US text for this field"
          style={{ marginLeft: 6, fontSize: 12, color: 'var(--theme-elevation-500)' }}
        >
          (US text)
        </span>
      ) : null}
    </>
  )
}
