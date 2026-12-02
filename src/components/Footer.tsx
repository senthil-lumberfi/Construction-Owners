import Link from 'next/link'

import { LogoMark } from '@/components/icons'
import { getFooterData, getSiteSettings } from '@/lib/data'
import { routes } from '@/lib/routes'

/** SEO footer (live site `footer.seo`): 4 link columns, logo and disclaimer. */
export async function Footer() {
  const [{ guides, segments, states, cities }, site] = await Promise.all([
    getFooterData(),
    getSiteSettings(),
  ])

  return (
    <footer className="seo">
      <div className="wrap">
        <h2>{site.footerHeading}</h2>
        <p className="intro">{site.footerSubheading}</p>
        <div className="seo-cols">
          <div>
            <h3>Popular guides</h3>
            <ul>
              {guides.map((g) => (
                <li key={g.id}>
                  <Link href={routes.guide(g.slug)}>{g.linkLabel}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>By segment</h3>
            <ul>
              {segments.map((s) => (
                <li key={s.id}>
                  <Link href={routes.segment(s.slug)}>{s.label} events 2027</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>By state and province</h3>
            <ul>
              {states.map((r) => (
                <li key={r.id}>
                  <Link href={routes.region(r.slug)}>Construction events in {r.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>By city</h3>
            <ul>
              {cities.map((c) => (
                <li key={c.id}>
                  <Link href={routes.city(c.slug)}>{c.name} construction events</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="base">
          <Link className="brand" href="/">
            <span className="logo">
              <LogoMark />
            </span>
            <span>
              <b>Construction Owners</b>
            </span>
          </Link>
          <p>{site.footerDisclaimer}</p>
        </div>
      </div>
    </footer>
  )
}
