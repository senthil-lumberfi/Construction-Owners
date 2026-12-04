import Image from 'next/image'
import Link from 'next/link'

import { getFooterData, getSiteSettings } from '@/lib/data'
import { routes } from '@/lib/routes'
import { Section } from '@/components/Section'
import { hasContent } from '@/lib/hasContent'

/** Footer (design `renderFooter`): four link columns, logo and disclaimer. */
export async function Footer() {
  const [{ guides, segments, states, cities }, site] = await Promise.all([
    getFooterData(),
    getSiteSettings(),
  ])

  const columns = [
    {
      title: 'Popular guides',
      links: guides.map((g) => ({ href: routes.guide(g.slug), label: g.linkLabel })),
    },
    {
      title: 'By segment',
      links: segments.map((s) => ({
        href: routes.segment(s.slug),
        label: hasContent(s.label) ? `${s.label} events 2027` : '',
      })),
    },
    {
      title: 'By state and province',
      links: states.map((r) => ({
        href: routes.region(r.slug),
        label: hasContent(r.name) ? `Construction events in ${r.name}` : '',
      })),
    },
    {
      title: 'By city',
      links: cities.map((c) => ({
        href: routes.city(c.slug),
        label: hasContent(c.name) ? `${c.name} construction events` : '',
      })),
    },
  ]
    .map((col) => ({ ...col, links: col.links.filter((l) => hasContent(l.label)) }))
    .filter((col) => col.links.length)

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
          <Link className="logo" href="/" aria-label="Construction Owners, home">
            <Image
              src="/brand/logo-full.png"
              alt="Construction Owners"
              width={173}
              height={48}
              unoptimized
            />
          </Link>
          <Section show={hasContent(site.footerDisclaimer)}>
            <p>{site.footerDisclaimer}</p>
          </Section>
        </div>
      </div>
    </footer>
  )
}
