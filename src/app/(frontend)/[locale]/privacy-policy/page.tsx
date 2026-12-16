import type { Metadata } from 'next'
import { Fragment } from 'react'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { PRIVACY_POLICY, type PolicyInline } from '@/data/privacy-policy'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { pageKey } from '@/lib/indexable'
import { routesFor } from '@/lib/routes'
import { resolveSeo } from '@/lib/seo'
import { siteLocale } from '@/lib/site-locale'

export const revalidate = 3600

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await siteLocale(params)
  const policy = PRIVACY_POLICY[locale]
  const intro = policy.blocks.find((b) => 'p' in b)
  return resolveSeo(null, {
    locale,
    title: policy.title,
    description:
      intro && 'p' in intro ? intro.p.map((x) => (typeof x === 'string' ? x : '')).join('') : null,
    path: routesFor(locale).privacy(),
    key: pageKey.privacy,
  })
}

function Inline({ part }: { part: PolicyInline }) {
  if (typeof part === 'string') return part
  if ('strong' in part) return <strong>{part.strong}</strong>
  return <a href={part.href}>{part.text}</a>
}

/**
 * Privacy policy (the text of the client's main site, word for word:
 * src/data/privacy-policy.ts), one per site: /privacy-policy and /ca/privacy-policy.
 */
export default async function PrivacyPolicyPage({ params }: Props) {
  const locale = await siteLocale(params)
  const policy = PRIVACY_POLICY[locale]
  return (
    <div className="wrap">
      <div className="page-h">
        <Breadcrumbs crumbs={getBreadcrumbs('privacy', { title: policy.title }, locale)} />
        <h1 className="display">{policy.title}</h1>
        <p>{policy.effective}</p>
      </div>
      <div className="prose">
        {policy.blocks.map((b, i) =>
          'h2' in b ? (
            <h2 key={i}>{b.h2}</h2>
          ) : (
            <p key={i}>
              {b.p.map((part, j) => (
                <Fragment key={j}>
                  <Inline part={part} />
                </Fragment>
              ))}
            </p>
          ),
        )}
      </div>
    </div>
  )
}
