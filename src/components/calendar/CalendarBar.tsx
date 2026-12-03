'use client'

/**
 * One calendar bar (design `.bar`). Client component so the "You're going" outline
 * can come from the visitor's list, and for the design's hover tooltip (`.tip`).
 */
import Link from 'next/link'
import { useEffect, useRef, type CSSProperties } from 'react'

import { useVisitor } from '@/components/VisitorProvider'
import { cn } from '@/lib/utils'

export function CalendarBar({
  eventId,
  href,
  className,
  style,
  tip,
  label,
}: {
  eventId: string
  href: string
  className: string
  style: CSSProperties
  tip: string
  label: string
}) {
  const { isGoing } = useVisitor()
  return (
    <Link
      className={cn(className, isGoing(eventId) && 'g')}
      href={href}
      prefetch={false}
      style={style}
      data-tip={tip}
      aria-label={label}
    />
  )
}

/** The design's tooltip: follows the mouse over any `.bar` with a `data-tip`. */
export function CalendarTip() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const tip = ref.current
    if (!tip) return
    const over = (ev: MouseEvent) => {
      const b = (ev.target as Element | null)?.closest<HTMLElement>('.bar[data-tip]')
      if (!b) {
        tip.style.display = 'none'
        return
      }
      tip.textContent = b.dataset.tip ?? ''
      tip.style.display = 'block'
    }
    const move = (ev: MouseEvent) => {
      if (tip.style.display !== 'block') return
      tip.style.left = `${Math.min(ev.clientX + 12, window.innerWidth - 270)}px`
      tip.style.top = `${ev.clientY + 14}px`
    }
    document.addEventListener('mouseover', over)
    document.addEventListener('mousemove', move)
    return () => {
      document.removeEventListener('mouseover', over)
      document.removeEventListener('mousemove', move)
    }
  }, [])
  return <div className="tip" ref={ref} role="tooltip" />
}
