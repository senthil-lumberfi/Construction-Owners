'use client'

/**
 * One line under the "I'm going", event guide and "Get updates" forms: "We use your
 * details to send event updates. See our Privacy policy." The wording is per country
 * (Navigation & footer → Privacy); the words in [square brackets] link to the privacy
 * policy page while it's published on this site, and stay plain text otherwise.
 */
import Link from 'next/link'
import { createContext, useContext, type ReactNode } from 'react'

import { noteParts } from '@/lib/site-pages'

interface PrivacyNoteValue {
  text: string
  /** The privacy policy page on this site; null while it isn't published here. */
  href: string | null
}

const PrivacyNoteContext = createContext<PrivacyNoteValue>({ text: '', href: null })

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
