'use client'

/**
 * Sticky section nav for media partner events (reference `.hub-nav`): jumps to
 * Overview / News feed / From the event floor / Media gallery and tracks the
 * section in view. Sections with nothing in them are hidden on the page, so their
 * links are left out; with none left, the nav isn't shown.
 */
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

const SECTIONS = [
  { id: 'ev-top', label: 'overview' },
  { id: 'hub-news', label: 'news' },
  { id: 'hub-floor', label: 'floor' },
  { id: 'hub-gallery', label: 'gallery' },
] as const

export function HubNav({ counts }: { counts: { news: number; videos: number; photos: number } }) {
  const t = useTranslations('hub')
  const [active, setActive] = useState<string>('ev-top')
  const count: Record<string, number | undefined> = {
    'hub-news': counts.news,
    'hub-floor': counts.videos,
    'hub-gallery': counts.photos,
  }
  const sections = SECTIONS.filter((s) => s.id === 'ev-top' || (count[s.id] ?? 0) > 0)

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) if (en.isIntersecting) setActive(en.target.id)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    for (const s of sections) {
      const el = document.getElementById(s.id)
      if (el) io.observe(el)
    }
    return () => io.disconnect()
    // The section list only changes with the counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counts.news, counts.videos, counts.photos])

  function jump(id: string) {
    const el = document.getElementById(id)
    if (!el) return
    const offset = id === 'ev-top' ? 90 : 130
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY - offset,
      behavior: reduce ? 'auto' : 'smooth',
    })
  }

  if (sections.length < 2) return null
  return (
    <nav className="hub-nav" aria-label={t('navLabel')}>
      {sections.map((s) => (
        <button
          key={s.id}
          type="button"
          className={active === s.id ? 'on' : undefined}
          aria-current={active === s.id ? 'true' : undefined}
          onClick={() => jump(s.id)}
        >
          {t(s.label)}
          {count[s.id] !== undefined ? <span className="cnt">{count[s.id]}</span> : null}
        </button>
      ))}
    </nav>
  )
}
