import type { Metadata, Viewport } from 'next'
import { Archivo } from 'next/font/google'
import type { ReactNode } from 'react'

import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { VisitorProvider } from '@/components/VisitorProvider'
import { getSegments } from '@/lib/data'

import './globals.css'

// Archivo variable: weight 400–900 plus the width axis (62–125) used by `.display`
// (font-stretch: 118%) and the poster numerals.
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  display: 'swap',
  variable: '--font-archivo',
})

export const metadata: Metadata = {
  title: {
    default: 'Construction Owners Events 2027 | Find construction events worth the trip',
    template: '%s | Construction Owners Events',
  },
  description:
    'Discover 2027 construction trade shows, conventions and association meetings across the US and Canada, picked for the people who run construction companies.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light dark',
}

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  const segments = (await getSegments()).map((s) => ({ slug: s.slug, label: s.label }))
  return (
    <html lang="en" className={archivo.variable}>
      <body>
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
