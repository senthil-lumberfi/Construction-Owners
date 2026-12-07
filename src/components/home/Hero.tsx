import Form from 'next/form'
import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { Poster } from '@/components/Poster'
import { shortRange } from '@/lib/dates'
import { place } from '@/lib/format'
import { localizePath } from '@/lib/locale-paths'
import { useCurrentLocale, useLang, useRoutes } from '@/lib/use-routes'
import type { HomeData } from '@/lib/types'
import { Section } from '@/components/Section'
import { hasContent, joinParts } from '@/lib/hasContent'

/** Home hero (design `section.hero`): heading, intro with the live count, search, quick links, hero card. */
export function Hero({
  eventCount,
  hero,
  quickLinks,
  copy,
}: Pick<HomeData, 'eventCount' | 'hero' | 'quickLinks'> & { copy: HomeData['copy']['hero'] }) {
  const t = useTranslations('home')
  const routes = useRoutes()
  const locale = useCurrentLocale()
  const lang = useLang()
  return (
    <section className="hero">
      <div className="wrap">
        <div>
          <h1 className="display">{copy.title}</h1>
          <Section show={hasContent(copy.lede)}>
            <p className="lede">{copy.lede.replaceAll('{count}', String(eventCount))}</p>
          </Section>
          {/* Plain GET form: works without JS; next/form makes it a client navigation. */}
          <Form className="search" role="search" action={routes.events()}>
            <label className="sr" htmlFor="hq">
              {t('searchLabel')}
            </label>
            <input
              id="hq"
              name="q"
              placeholder={copy.searchPlaceholder || undefined}
              autoComplete="off"
            />
            <button className="btn pri" type="submit">
              {t('searchButton')}
            </button>
          </Form>
          {quickLinks.length ? (
            <div className="quick">
              {quickLinks.map((q) => (
                <Link key={q.path + q.label} href={localizePath(q.path, locale)}>
                  {q.label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
        {hero ? (
          <Link className="hero-card" href={routes.event(hero.event.slug)}>
            <Poster event={hero.event} badge={hero.badge} />
            <h3>{hero.event.name}</h3>
            <p>
              {joinParts([
                shortRange(hero.event, lang),
                hero.event.startDate.slice(0, 4),
                place(hero.event),
              ])}
            </p>
          </Link>
        ) : null}
      </div>
    </section>
  )
}
