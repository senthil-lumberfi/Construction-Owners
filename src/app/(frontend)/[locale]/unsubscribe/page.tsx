import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { Chip } from '@/components/Chip'
import { routesFor } from '@/lib/routes'
import { siteLocale } from '@/lib/site-locale'
import { applyUnsubscribe } from '@/lib/unsubscribe-actions'
import { verifyUnsubscribeToken } from '@/lib/unsubscribe'

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/unsubscribe'>): Promise<Metadata> {
  const locale = await siteLocale(params)
  const t = await getTranslations({ locale, namespace: 'unsubscribe' })
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/**
 * Unsubscribe page (spec §7d). The link only shows a button, so mail scanners that
 * open links can't unsubscribe anyone; the button (or the one-click header) does it.
 */
export default async function UnsubscribePage({
  params,
  searchParams,
}: PageProps<'/[locale]/unsubscribe'>) {
  const locale = await siteLocale(params)
  const routes = routesFor(locale)
  const t = await getTranslations({ locale, namespace: 'unsubscribe' })
  const sp = await searchParams
  const token = typeof sp.token === 'string' ? sp.token : ''
  const done = sp.done === 'all' || sp.done === 'event' ? sp.done : null
  const valid = Boolean(verifyUnsubscribeToken(token))

  async function confirm(formData: FormData) {
    'use server'
    const value = String(formData.get('token') ?? '')
    const res = await applyUnsubscribe(value)
    redirect(
      res.ok
        ? `${routes.unsubscribe()}?done=${res.scope}`
        : `${routes.unsubscribe()}?token=${encodeURIComponent(value)}`,
    )
  }

  return (
    <div className="wrap">
      <div className="page-h">
        {done ? (
          <>
            <h1 className="display">{t('doneTitle')}</h1>
            <p>{done === 'all' ? t('doneAll') : t('doneEvent')}</p>
          </>
        ) : valid ? (
          <>
            <h1 className="display">{t('confirmTitle')}</h1>
            <p>{token.startsWith('v.') ? t('confirmAll') : t('confirmEvent')}</p>
            <form action={confirm} style={{ marginTop: 20 }}>
              <input type="hidden" name="token" value={token} />
              <button type="submit" className="btn pri">
                {t('button')}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="display">{t('invalidTitle')}</h1>
            <p>{t('invalid')}</p>
          </>
        )}
      </div>
      <div className="ev-tags" style={{ marginTop: 8 }}>
        <Chip href={routes.home()}>{t('explore')}</Chip>
        <Chip href={routes.myEvents()}>{t('myEvents')}</Chip>
      </div>
    </div>
  )
}
