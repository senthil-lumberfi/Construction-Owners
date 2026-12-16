import type { Metadata, Viewport } from 'next'
import { Archivo } from 'next/font/google'
import { NextIntlClientProvider } from 'next-intl'
import { getTranslations } from 'next-intl/server'

import { Footer } from '@/components/Footer'
import { GeoBar } from '@/components/GeoBar'
import { Header } from '@/components/Header'
import { JsonLd, siteJsonLd } from '@/components/JsonLd'
import { PrivacyNoteProvider } from '@/components/PrivacyNote'
import { VisitorProvider } from '@/components/VisitorProvider'
import { getAllSegments, getNavigation, getPrivacyPath, getSiteSettings } from '@/lib/data'
import { LOCALE_CODES, langOf } from '@/lib/locales'
import { siteLocale } from '@/lib/site-locale'
import { siteUrl } from '@/lib/site-url'

import '../globals.css'

// Archivo variable: weight 400–900 plus the width axis (62–125) used by `.display`
// (font-stretch: 118%) and the poster numerals, as in the design.
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  display: 'swap',
  variable: '--font-archivo',
})

/** One layout per site: /us/… (the US site, served without a prefix) and /ca/…. */
export function generateStaticParams() {
  return LOCALE_CODES.map((locale) => ({ locale }))
}

/** Default title, template and meta description come from the site-settings global. */
export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const locale = await siteLocale(params)
  const site = await getSiteSettings(locale)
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
  colorScheme: 'light',
}

export default async function FrontendLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const locale = await siteLocale(params)
  const [segmentList, site, nav, privacyPath, t] = await Promise.all([
    getAllSegments(locale),
    getSiteSettings(locale),
    getNavigation(locale),
    getPrivacyPath(locale),
    getTranslations({ locale, namespace: 'layout' }),
  ])
  const segments = segmentList.map((s) => ({ slug: s.slug, label: s.label }))
  return (
    // data-scroll-behavior: the design uses smooth scrolling; Next turns it off while navigating.
    <html lang={langOf(locale)} className={archivo.variable} data-scroll-behavior="smooth">
      <body>
        <JsonLd data={siteJsonLd(site, siteUrl(), locale)} />
        <a className="sr skip" href="#app">
          {t('skip')}
        </a>
        <NextIntlClientProvider>
          <PrivacyNoteProvider text={nav.formPrivacyNote} href={privacyPath}>
            <VisitorProvider segments={segments}>
              <GeoBar />
              <Header links={nav.headerLinks} />
              <main id="app">{children}</main>
              <Footer locale={locale} />
            </VisitorProvider>
          </PrivacyNoteProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
