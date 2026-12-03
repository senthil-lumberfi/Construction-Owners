import Image from 'next/image'
import Link from 'next/link'

import { getFooterData, getSiteSettings } from '@/lib/data'
import { routes } from '@/lib/routes'

/** Footer (design `renderFooter`): four link columns, logo and disclaimer. */
export async function Footer() {
  const [{ guides, segments, states, cities }, site] = await Promise.all([
    getFooterData(),
    getSiteSettings(),
  ])

  return (
    <footer>
      <div className="wrap">
        <h2>{site.footerHeading}</h2>
        <p className="sub">{site.footerSubheading}</p>
        <div className="fcols">
          <div>
            <h3>Popular guides</h3>
            {guides.map((g) => (
              <Link key={g.id} href={routes.guide(g.slug)}>
                {g.linkLabel}
              </Link>
            ))}
          </div>
          <div>
            <h3>By segment</h3>
            {segments.map((s) => (
              <Link key={s.id} href={routes.segment(s.slug)}>
                {s.label} events 2027
              </Link>
            ))}
          </div>
          <div>
            <h3>By state and province</h3>
            {states.map((r) => (
              <Link key={r.id} href={routes.region(r.slug)}>
                Construction events in {r.name}
              </Link>
            ))}
          </div>
          <div>
            <h3>By city</h3>
            {cities.map((c) => (
              <Link key={c.id} href={routes.city(c.slug)}>
                {c.name} construction events
              </Link>
            ))}
          </div>
        </div>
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
          <p>{site.footerDisclaimer}</p>
        </div>
      </div>
    </footer>
  )
}
