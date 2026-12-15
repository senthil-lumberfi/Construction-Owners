/**
 * One banner, laid over its spot's reserved box. Text ads keep the design's cream card
 * (`adHTML`); image banners fill the box (cropped to fit, centred) with the wide image,
 * or the sidebar image in narrow spots. Links carry rel="sponsored" (spec §5).
 */
import { useTranslations } from 'next-intl'

import type { Banner, ImageBanner } from '@/lib/types'
import { cn } from '@/lib/utils'

function linkProps(b: Banner) {
  return b.newTab
    ? { target: '_blank', rel: 'sponsored noopener noreferrer' }
    : { rel: 'sponsored noopener' }
}

export function BannerView({
  banner: b,
  side = false,
  narrow = false,
}: {
  banner: Banner
  /** The event sidebar's stacked card. */
  side?: boolean
  /** Picked for a narrow spot (sidebar or phone): image banners use the sidebar image. */
  narrow?: boolean
}) {
  const t = useTranslations('banner')
  const label = b.showLabel ? <span className="spon">{t('sponsored')}</span> : null
  const aria = b.showLabel ? t('sponsored') : t('banner')

  if (b.kind === 'text') {
    return (
      <aside className={cn('ad', 'ad-pick', side && 'side')} aria-label={aria}>
        {label}
        {b.logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- editor upload, any shape
          <img
            className={cn('lg', b.logo.size)}
            src={b.logo.image.url}
            alt={b.logo.alt}
            width={b.logo.image.width ?? undefined}
            height={b.logo.image.height ?? undefined}
            decoding="async"
          />
        ) : b.wordmark ? (
          <span className="lw">{b.wordmark}</span>
        ) : null}
        <div>
          <b>{b.headline}</b>
          {b.body ? <p>{b.body}</p> : null}
        </div>
        {b.linkUrl ? (
          <a className="btn" href={b.linkUrl} {...linkProps(b)}>
            {b.buttonLabel || t('learnMore')}
          </a>
        ) : null}
      </aside>
    )
  }

  const picture = <BannerImg banner={b} narrow={narrow} />
  return (
    <aside className={cn('ad', 'ad-pick', 'ad-img', side && 'side')} aria-label={aria}>
      {label}
      {b.linkUrl ? (
        <a href={b.linkUrl} {...linkProps(b)}>
          {picture}
        </a>
      ) : (
        picture
      )}
    </aside>
  )
}

function BannerImg({ banner: b, narrow }: { banner: ImageBanner; narrow: boolean }) {
  const img = narrow ? (b.sidebarImage ?? b.wideImage) : b.wideImage
  return (
    // eslint-disable-next-line @next/next/no-img-element -- editor uploads at a set size
    <img
      src={img.url}
      alt={b.alt}
      width={img.width ?? undefined}
      height={img.height ?? undefined}
      decoding="async"
    />
  )
}
