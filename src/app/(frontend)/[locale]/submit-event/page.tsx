import type { Metadata } from 'next'

import { FormPage, formPageMetadata } from '@/components/FormPage'
import { siteLocale } from '@/lib/site-locale'

export const revalidate = 3600

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/submit-event'>): Promise<Metadata> {
  return formPageMetadata(await siteLocale(params), 'submitEvent')
}

/** Submit an event: the HubSpot form (Site settings → Form pages). */
export default async function SubmitEventPage({ params }: PageProps<'/[locale]/submit-event'>) {
  return <FormPage locale={await siteLocale(params)} page="submitEvent" />
}
