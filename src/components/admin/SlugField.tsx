'use client'

/**
 * URL slug input for the admin. On a new document it fills in from the name/title
 * as the editor types (locked). "Edit" unlocks it for a custom slug, which then
 * stays put; "Use name" fills it from the name again. Saved documents keep their
 * slug until someone edits it, since it is part of a live address.
 * The server still normalizes it and adds -2, -3… when it is taken (see shared.ts).
 */
import { TextInput, useDocumentInfo, useField, useFormFields } from '@payloadcms/ui'
import type { StaticDescription, TextFieldClientProps } from 'payload'
import { useEffect, useState } from 'react'

import { slugify } from '@/lib/format'

import { LocaleInherit } from './LocaleInherit'

const btn: React.CSSProperties = {
  background: 'none',
  border: 0,
  padding: '0 6px',
  color: 'var(--theme-elevation-800)',
  textDecoration: 'underline',
  textUnderlineOffset: 2,
  cursor: 'pointer',
  font: 'inherit',
  fontSize: 13,
  whiteSpace: 'nowrap',
}

export function SlugField({
  field,
  path: pathFromProps,
  readOnly,
  from,
}: TextFieldClientProps & { from: string }) {
  const path = pathFromProps ?? field.name
  const { value, setValue, showError } = useField<string>({ path })
  const source = useFormFields(([fields]) => fields[from]?.value) as string | undefined
  const { id } = useDocumentInfo()
  const [locked, setLocked] = useState(true)
  // New documents follow the name until a custom slug is typed.
  const [follow, setFollow] = useState(!id)

  useEffect(() => {
    if (!follow) return
    const next = slugify(source ?? '')
    if (next !== (value ?? '')) setValue(next)
  }, [follow, source, value, setValue])

  const description = field.admin?.description as StaticDescription | undefined
  const placeholder = field.admin?.placeholder as string | undefined

  return (
    <TextInput
      path={path}
      label={field.label || 'URL slug'}
      required={field.required}
      description={description}
      placeholder={placeholder}
      value={value ?? ''}
      showError={showError}
      readOnly={readOnly || locked}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
        setFollow(false)
        setValue(e.target.value)
      }}
      AfterInput={
        readOnly ? undefined : (
          <div style={{ display: 'flex', gap: 2, marginTop: 6, justifyContent: 'flex-end' }}>
            {/* Canada: "Inherited from US" / "Edited for Canada" (see LocaleInherit). */}
            <div style={{ marginRight: 'auto', marginTop: -6 }}>
              <LocaleInherit kind="text" path={path} />
            </div>
            {!locked ? (
              <button
                type="button"
                style={btn}
                onClick={() => {
                  setValue(slugify(source ?? ''))
                  setFollow(!id)
                }}
              >
                Use name
              </button>
            ) : null}
            <button
              type="button"
              style={btn}
              aria-pressed={!locked}
              aria-label={locked ? 'Edit the URL slug' : 'Lock the URL slug'}
              onClick={() => setLocked((l) => !l)}
            >
              {locked ? 'Edit' : 'Lock'}
            </button>
          </div>
        )
      }
    />
  )
}
