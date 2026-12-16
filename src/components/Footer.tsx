import Image from 'next/image'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

import { getFooterData, getSitePage, getSiteSettings } from '@/lib/data'
import type { Locale } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { Section } from '@/components/Section'
import { hasContent } from '@/lib/hasContent'
import { copyrightLine, type NavLink } from '@/lib/nav'
import { SocialIcon } from '@/components/SocialIcon'
import { PRIVACY_SLUG } from '@/lib/site-pages'
import { addressLines, socialLinks } from '@/lib/social'

/** A footer link: internal ones through Next.js, others (and new-tab ones) as plain links. */
function FooterLink({ link, className }: { link: NavLink; className?: string }) {
  const tab = link.newTab ? { target: '_blank', rel: 'noopener' } : {}
  return link.external ? (
    <a className={className} href={link.href} {...tab}>
      {link.label}
    </a>
  ) : (
    <Link className={className} href={link.href} {...tab}>
      {link.label}
    </Link>
  )
}

/**
 * Footer (design `renderFooter`): heading and subheading, the automatic link columns and
 * any custom ones, logo, social links, disclaimer, then copyright and bottom links (plus
 * the privacy policy once it's published: Content → Pages). All
 * set up per country in "Navigation & footer" (the postal address comes from Site
 * settings); each part is left out when it's empty.
 */
export async function Footer({ locale }: { locale: Locale }) {
  const [{ guides, segments, states, cities, nav }, site, privacy, t] = await Promise.all([
    getFooterData(locale),
    getSiteSettings(locale),
    getSitePage(locale, PRIVACY_SLUG),
    getTranslations({ locale, namespace: 'footer' }),
  ])
  const routes = routesFor(locale)
  const auto = nav.autoColumns
  const internal = (href: string, label: string): NavLink => ({
    href,
    label,
    newTab: false,
    external: false,
  })

  const columns = [
    {
      key: 'guides',
      title: auto.guides.heading ?? t('guides'),
      links: guides.map((g) => internal(routes.guide(g.slug), g.linkLabel)),
    },
    {
      key: 'segments',
      title: auto.segments.heading ?? t('segments'),
      links: segments.map((s) =>
        internal(
          routes.segment(s.slug),
          hasContent(s.label) ? t('segmentLink', { name: s.label }) : '',
        ),
      ),
    },
    {
      key: 'states',
      title: auto.states.heading ?? t('states'),
      links: states.map((r) =>
        internal(routes.region(r.slug), hasContent(r.name) ? t('stateLink', { name: r.name }) : ''),
      ),
    },
    {
      key: 'cities',
      title: auto.cities.heading ?? t('cities'),
      links: cities.map((c) =>
        internal(routes.city(c.slug), hasContent(c.name) ? t('cityLink', { name: c.name }) : ''),
      ),
    },
    ...nav.footerColumns.map((col, i) => ({
      key: `custom-${i}`,
      title: col.heading,
      links: col.links,
    })),
  ]
    .map((col) => ({ ...col, links: col.links.filter((l) => hasContent(l.label)) }))
    .filter((col) => col.links.length)

  // The privacy policy, once published on this site, ends the bottom links (unless
  // they already link to it).
  const privacyHref = privacy ? routes.page(privacy.slug) : null
  const bottomLinks =
    privacy && privacyHref && !nav.bottomLinks.some((l) => l.href === privacyHref)
      ? [...nav.bottomLinks, internal(privacyHref, privacy.title)]
      : nav.bottomLinks

  const address = addressLines(site.postalAddress)
  const social = socialLinks(nav.social)
  const copyright = copyrightLine(nav.copyright, new Date().getFullYear())

  return (
    <footer>
      <div className="wrap">
        <Section show={hasContent(nav.footerHeading)}>
          <h2>{nav.footerHeading}</h2>
        </Section>
        <Section show={hasContent(nav.footerSubheading)}>
          <p className="sub">{nav.footerSubheading}</p>
        </Section>
        {/* Each link needs a label; a column with no links is left out. */}
        <Section show={columns.length}>
          <div className="fcols">
            {columns.map((col) => (
              <div key={col.key}>
                <h3>{col.title}</h3>
                {col.links.map((l, i) => (
                  <FooterLink key={`${l.href}-${i}`} link={l} />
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
            {/* Site settings: each line of the address. Navigation & footer: the social links that are set. */}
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
          <Section show={hasContent(nav.footerDisclaimer)}>
            <p>{nav.footerDisclaimer}</p>
          </Section>
        </div>
        <Section show={hasContent(copyright) || bottomLinks.length}>
          <div className="flegal">
            <Section show={hasContent(copyright)}>
              <p>{copyright}</p>
            </Section>
            <Section show={bottomLinks.length}>
              <nav aria-label={t('legalLabel')}>
                {bottomLinks.map((l, i) => (
                  <FooterLink key={`${l.href}-${i}`} link={l} />
                ))}
              </nav>
            </Section>
          </div>
        </Section>
      </div>
    </footer>
  )
}
