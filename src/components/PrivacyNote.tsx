'use client'

/**
 * One line under the "I'm going", event guide and "Get updates" forms: "We use your
 * details to send event updates. See our Privacy policy." The wording is per country
 * (Navigation & footer → Privacy); the words in [square brackets] link to this site's
 * privacy policy page.
 */
import Link from 'next/link'
import { createContext, useContext, type ReactNode } from 'react'

import { noteParts } from '@/lib/privacy'

interface PrivacyNoteValue {
  text: string
  /** This site's privacy policy page. */
  href: string
}

const PrivacyNoteContext = createContext<PrivacyNoteValue>({ text: '', href: '' })

export function PrivacyNoteProvider({
  text,
  href,
  children,
}: PrivacyNoteValue & { children: ReactNode }) {
  return (
    <PrivacyNoteContext.Provider value={{ text, href }}>{children}</PrivacyNoteContext.Provider>
  )
}

export function PrivacyNote({ className }: { className?: string }) {
  const { text, href } = useContext(PrivacyNoteContext)
  const { before, link, after } = noteParts(text)
  if (!(before + link + after).trim()) return null
  return (
    <p className={className ? `privacy-note ${className}` : 'privacy-note'}>
      {before}
      {link ? (
        href ? (
          <Link href={href} target="_blank">
            {link}
          </Link>
        ) : (
          link
        )
      ) : null}
      {after}
    </p>
  )
}
