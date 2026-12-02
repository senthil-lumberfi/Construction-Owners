'use client'

/**
 * One calendar bar (live site `a.bar`). Client component only so the "You're
 * going" outline can come from the visitor's saved list.
 */
import Link from 'next/link'
import type { CSSProperties } from 'react'

import { useVisitor } from '@/components/VisitorProvider'
import { cn } from '@/lib/utils'

export function CalendarBar({
  eventId,
  href,
  className,
  style,
  title,
  label,
}: {
  eventId: string
  href: string
  className: string
  style: CSSProperties
  title: string
  label: string
}) {
  const { isGoing } = useVisitor()
  return (
    <Link
      className={cn(className, isGoing(eventId) && 'going')}
      href={href}
      prefetch={false}
      style={style}
      title={title}
      aria-label={label}
    />
  )
}
