import Image from 'next/image'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

import { getFooterData, getSiteSettings } from '@/lib/data'
import type { Locale } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { Section } from '@/components/Section'
import { hasContent } from '@/lib/hasContent'
import { SocialIcon } from '@/components/SocialIcon'
import { addressLines, socialLinks } from '@/lib/social'

/**
 * Footer (design `renderFooter`): four link columns, logo and disclaimer. Each column
 * can be hidden per country ("Show on" in Site settings).
 */
export async function Footer({ locale }: { locale: Locale }) {
  const [{ guides, segments, states, cities }, site, t] = await Promise.all([
    getFooterData(locale),
    getSiteSettings(locale),
    getTranslations({ locale, namespace: 'footer' }),
  ])
  const routes = routesFor(locale)
  const show = site.showOn

  const columns = [
    {
      title: t('guides'),
      shown: show.footerGuides,
      links: guides.map((g) => ({ href: routes.guide(g.slug), label: g.linkLabel })),
    },
    {
      title: t('segments'),
      shown: show.footerSegments,
      links: segments.map((s) => ({
        href: routes.segment(s.slug),
        label: hasContent(s.label) ? t('segmentLink', { name: s.label }) : '',
      })),
    },
    {
      title: t('states'),
      shown: show.footerStates,
      links: states.map((r) => ({
        href: routes.region(r.slug),
        label: hasContent(r.name) ? t('stateLink', { name: r.name }) : '',
      })),
    },
    {
      title: t('cities'),
      shown: show.footerCities,
      links: cities.map((c) => ({
        href: routes.city(c.slug),
        label: hasContent(c.name) ? t('cityLink', { name: c.name }) : '',
      })),
    },
  ]
    .filter((col) => col.shown)
    .map((col) => ({ ...col, links: col.links.filter((l) => hasContent(l.label)) }))
    .filter((col) => col.links.length)

  const address = addressLines(site.postalAddress)
  const social = socialLinks(site.social)

  return (
    <footer>
      <div className="wrap">
        <Section show={hasContent(site.footerHeading)}>
          <h2>{site.footerHeading}</h2>
        </Section>
        <Section show={hasContent(site.footerSubheading)}>
          <p className="sub">{site.footerSubheading}</p>
        </Section>
        {/* Each link needs a label; a column with no links is left out. */}
        <Section show={columns.length}>
          <div className="fcols">
            {columns.map((col) => (
              <div key={col.title}>
                <h3>{col.title}</h3>
                {col.links.map((l) => (
                  <Link key={l.href} href={l.href}>
                    {l.label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </Section>
        <div className="fbot">
          <div className="fbrand">
            <Link className="logo" href={routes.home()} aria-label={t('logoLabel')}>
              <Image
                src="/brand/logo-full.png"
                alt="Construction Owners"
                width={173}
                height={48}
                unoptimized
              />
            </Link>
            {/* Site settings: each line of the address, and only the social links that are set. */}
            <Section show={address.length}>
              <address>
                {address.map((line, i) => (
                  <span key={i}>{line}</span>
                ))}
              </address>
            </Section>
            <Section show={social.length}>
              <ul className="social" aria-label={t('socialLabel')}>
                {social.map((l) => (
                  <li key={l.network}>
                    <a href={l.url} target="_blank" rel="noopener me" aria-label={l.label}>
                      <SocialIcon network={l.network} />
                    </a>
                  </li>
                ))}
              </ul>
            </Section>
          </div>
          <Section show={hasContent(site.footerDisclaimer)}>
            <p>{site.footerDisclaimer}</p>
          </Section>
        </div>
      </div>
    </footer>
  )
}
