import type { Metadata } from 'next'

import { FormPage, formPageMetadata } from '@/components/FormPage'
import { siteLocale } from '@/lib/site-locale'

export const revalidate = 3600

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/media-partner'>): Promise<Metadata> {
  return formPageMetadata(await siteLocale(params), 'mediaPartner')
}

/** Become a media partner: the HubSpot form (Site settings → Form pages). */
export default async function MediaPartnerPage({ params }: PageProps<'/[locale]/media-partner'>) {
  return <FormPage locale={await siteLocale(params)} page="mediaPartner" />
}
