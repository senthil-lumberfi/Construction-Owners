/**
 * A banner spot (Marketing → Banners). Every page template places these; each shows
 * the best matching banner (src/lib/banners.ts) or renders nothing at all.
 *
 * Text ads keep the design's cream card (`adHTML`); image banners use the same box
 * with <picture> (mobile image under 760 px). Links carry rel="sponsored" (spec §5).
 */
import { getBanner } from '@/lib/data'
import type { Banner, BannerContext, BannerPage, BannerPosition, ImageBanner } from '@/lib/types'
import { cn } from '@/lib/utils'

export async function BannerSlot({
  page,
  position,
  context,
  wrap = false,
}: {
  page: BannerPage
  position: BannerPosition
  /** The page's own ids, matched against "Only these specific items". */
  context?: BannerContext
  /** Put it in the page container (for spots outside one, e.g. under the home hero). */
  wrap?: boolean
}) {
  const banner = await getBanner(page, position, context)
  if (!banner) return null
  const view = (
    <BannerView
      banner={banner}
      side={position === 'event-sidebar'}
      eager={position === 'below-hero'}
    />
  )
  return wrap ? <div className="wrap">{view}</div> : view
}

function linkProps(b: Banner) {
  return b.newTab
    ? { target: '_blank', rel: 'sponsored noopener noreferrer' }
    : { rel: 'sponsored noopener' }
}

export function BannerView({
  banner: b,
  side = false,
  eager = false,
}: {
  banner: Banner
  side?: boolean
  /** Below-hero banners are near the top of the page: load the image straight away. */
  eager?: boolean
}) {
  const label = b.showLabel ? <span className="spon">Sponsored</span> : null
  const aria = b.showLabel ? 'Sponsored' : 'Banner'

  if (b.kind === 'text') {
    return (
      <aside className={cn('ad', side && 'side')} aria-label={aria}>
        {label}
        {b.wordmark ? <span className="lw">{b.wordmark}</span> : null}
        <div>
          <b>{b.headline}</b>
          {b.body ? <p>{b.body}</p> : null}
        </div>
        {b.linkUrl ? (
          <a className="btn" href={b.linkUrl} {...linkProps(b)}>
            {b.buttonLabel || 'Learn more'}
          </a>
        ) : null}
      </aside>
    )
  }

  const picture = <BannerPicture banner={b} side={side} eager={eager} />
  return (
    <aside className={cn('ad', 'ad-img', side && 'side')} aria-label={aria}>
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

function BannerPicture({
  banner: b,
  side,
  eager,
}: {
  banner: ImageBanner
  side: boolean
  eager: boolean
}) {
  // The sidebar is phone-width (340 px), so it uses the mobile image when there is one.
  const main = side ? (b.mobileImage ?? b.desktopImage) : b.desktopImage
  const mobile = side ? null : b.mobileImage
  return (
    <picture>
      {mobile ? (
        <source
          media="(max-width: 760px)"
          srcSet={mobile.url}
          width={mobile.width ?? undefined}
          height={mobile.height ?? undefined}
        />
      ) : null}
      <img
        src={main.url}
        alt={b.alt}
        width={main.width ?? undefined}
        height={main.height ?? undefined}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
      />
    </picture>
  )
}
