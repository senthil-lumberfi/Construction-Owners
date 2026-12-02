import type { Metadata, Viewport } from 'next'
import { Archivo } from 'next/font/google'
import type { ReactNode } from 'react'

import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { VisitorProvider } from '@/components/VisitorProvider'
import { getSegments, getSiteSettings } from '@/lib/data'

import './globals.css'
import { JsonLd, siteJsonLd } from '@/components/JsonLd'
import { siteUrl } from '@/lib/site-url'

// Archivo variable: weight 400–900 plus the width axis (62–125) used by `.display`
// (font-stretch: 118%) and the poster numerals.
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  display: 'swap',
  variable: '--font-archivo',
})

/** Default title, template and meta description come from the site-settings global. */
export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteSettings()
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: site.defaultTitle, template: site.titleTemplate },
    description: site.defaultDescription,
    applicationName: site.siteName,
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light dark',
}

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  const [segmentList, site] = await Promise.all([getSegments(), getSiteSettings()])
  const segments = segmentList.map((s) => ({ slug: s.slug, label: s.label }))
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <JsonLd data={siteJsonLd(site, siteUrl())} />
        <a className="sr skip" href="#app">
          Skip to content
        </a>
        <VisitorProvider segments={segments}>
          <Header />
          <main id="app">{children}</main>
          <Footer />
        </VisitorProvider>
      </body>
    </html>
  )
}
