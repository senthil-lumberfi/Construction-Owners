'use client'

/**
 * "From the event floor" videos and "Media gallery" photos for media partner
 * events (reference `hubHTML` + `openMedia`), sharing one lightbox with
 * prev/next buttons and arrow keys.
 *
 * Videos are click-to-play: cards show a thumbnail (the uploaded one, else
 * YouTube's own), and the player iframe is only created when the visitor presses
 * play. Links are parsed by src/lib/video.ts.
 */
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { SceneArt } from '@/components/event/SceneArt'
import { UiIcon } from '@/components/icons'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog'
import {
  batchGallery,
  gridArea,
  ratioValue,
  type GalleryRatio,
  type PlacedTile,
} from '@/lib/gallery-layout'
import { joinParts } from '@/lib/hasContent'
import { focalPosition, mediaLoader } from '@/lib/media'
import type { GalleryItem, MediaRef, VideoItem } from '@/lib/types'
import { autoThumbnails, embedSrc, parseVideoUrl } from '@/lib/video'

type Open = { kind: 'video' | 'photo'; index: number } | null

function SecHead({
  id,
  icon,
  title,
  aside,
  children,
}: {
  id: string
  icon: 'video' | 'photo'
  title: string
  aside: ReactNode
  children: ReactNode
}) {
  return (
    <div className="ev-sec" id={id}>
      <div className="sec-head">
        <h2>
          <span className="ic">
            <UiIcon name={icon} />
          </span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </div>
  )
}

/**
 * YouTube's thumbnail, served straight from i.ytimg.com (no image optimization).
 * maxresdefault isn't made for every video: YouTube then sends a 120×90 grey
 * placeholder (or an error), so we step down to hqdefault, which always exists.
 */
function AutoThumb({ sources, fallback }: { sources: string[]; fallback: ReactNode }) {
  const [i, setI] = useState(0)
  const ref = useRef<HTMLImageElement>(null)
  const next = () => setI((n) => n + 1)
  const tooSmall = (img: HTMLImageElement) => img.naturalWidth > 0 && img.naturalWidth <= 120
  // The image may finish (or fail) before React attaches its handlers.
  useEffect(() => {
    const img = ref.current
    if (img?.complete && (img.naturalWidth === 0 || tooSmall(img))) next()
  }, [i])
  if (i >= sources.length) return <>{fallback}</>
  return (
    // eslint-disable-next-line @next/next/no-img-element -- third-party thumbnail, no optimization
    <img
      ref={ref}
      key={sources[i]}
      src={sources[i]}
      alt=""
      loading="lazy"
      decoding="async"
      onError={next}
      onLoad={(e) => {
        if (tooSmall(e.currentTarget)) next()
      }}
    />
  )
}

function Thumb({ v, index, eventKey }: { v: VideoItem; index: number; eventKey: string }) {
  const t = useTranslations('hub')
  const parsed = parseVideoUrl(v.embedUrl)
  const art = (
    <span className="bg">
      <SceneArt index={index + 3} id={`${eventKey}-v`} />
    </span>
  )
  return (
    // Shorts are portrait: letterboxed in the same 16:9 card instead of stretched.
    <span className={parsed?.vertical ? 'th vertical' : 'th'}>
      {v.thumbnail ? (
        <MediaImage media={v.thumbnail} alt="" sizes="(max-width: 760px) 100vw, 480px" />
      ) : parsed && autoThumbnails(parsed).length ? (
        <AutoThumb sources={autoThumbnails(parsed)} fallback={art} />
      ) : (
        art
      )}
      <span className="lbl">{t('interview')}</span>
      <span className="play">
        <UiIcon name="play" />
      </span>
      {v.duration ? <span className="dur">{v.duration}</span> : null}
      {v.who ? <span className="who">{v.who}</span> : null}
    </span>
  )
}

/** A Payload image that fills its box: Payload's sizes, cropped around the focal point. */
function MediaImage({ media, alt, sizes }: { media: MediaRef; alt: string; sizes: string }) {
  return (
    <Image
      loader={mediaLoader(media)}
      src={media.url}
      alt={alt}
      fill
      sizes={sizes}
      style={{ objectFit: 'cover', objectPosition: focalPosition(media) }}
    />
  )
}

/** Grid position (desktop + phone) as CSS variables read by `.gal button`. */
function tileStyle(t: PlacedTile<GalleryItem>): CSSProperties {
  const d = gridArea(t.desktop)
  const p = gridArea(t.phone)
  return { '--dc': d.column, '--dr': d.row, '--pc': p.column, '--pr': p.row } as CSSProperties
}

/**
 * Rough rendered width, so the browser picks a fitting size. The main column is
 * about 760px wide; one desktop grid column (of 12) is about 62px.
 */
function tileSizes(t: PlacedTile<GalleryItem>): string {
  return `(max-width: 640px) ${t.phoneBig ? 100 : 50}vw, ${t.desktop.cols * 63}px`
}

export function MediaHub({
  eventKey,
  eventName,
  videos,
  gallery,
  galleryRatio,
  galleryPaging,
}: {
  eventKey: string
  eventName: string
  videos: VideoItem[]
  gallery: GalleryItem[]
  /** Site settings → "Gallery aspect ratio"; every tile has this shape. */
  galleryRatio: GalleryRatio
  /** Site settings: photos shown first, and added per "Load more" click. */
  galleryPaging: { initial: number; batch: number }
}) {
  const t = useTranslations('hub')
  const [open, setOpen] = useState<Open>(null)
  // "Load more" batches, each its own mosaic. All photos are laid out up front so the
  // lightbox steps through every photo (in grid order), loaded or not.
  const batches = useMemo(
    () => batchGallery(gallery, (g) => g.highlight, galleryPaging.initial, galleryPaging.batch),
    [gallery, galleryPaging.initial, galleryPaging.batch],
  )
  const photos = useMemo(() => batches.flatMap((b) => b.tiles.map((t) => t.item)), [batches])
  const [shownBatches, setShownBatches] = useState(1)
  const shown = batches.slice(0, shownBatches)
  const shownCount = shown.reduce((n, b) => n + b.tiles.length, 0)
  const left = photos.length - shownCount
  // After "Load more": focus the first new photo and announce how many were added.
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([])
  const focusNext = useRef<number | null>(null)
  const [announce, setAnnounce] = useState('')
  useEffect(() => {
    if (focusNext.current === null) return
    tileRefs.current[focusNext.current]?.focus()
    focusNext.current = null
  }, [shownBatches])
  const loadMore = () => {
    const added = batches[shownBatches]?.tiles.length ?? 0
    if (!added) return
    focusNext.current = shownCount
    setShownBatches((b) => b + 1)
    setAnnounce(t('moreLoaded', { count: added }))
  }
  const list = open?.kind === 'video' ? videos : photos
  const step = (d: number) =>
    setOpen((o) => (o ? { ...o, index: (o.index + d + list.length) % list.length } : o))

  const video = open?.kind === 'video' ? videos[open.index] : null
  const playing = video ? parseVideoUrl(video.embedUrl) : null
  const photo = open?.kind === 'photo' ? photos[open.index] : null

  return (
    <>
      {/* Each section is left out when it has nothing to show (the hub nav drops its link). */}
      {videos.length ? (
        <SecHead
          id="hub-floor"
          icon="video"
          title={t('floor')}
          aside={<small>{t('floorAside')}</small>}
        >
          <>
            <div className="vid-grid feature">
              <button
                type="button"
                className="vid"
                aria-label={t('play', { title: videos[0].title })}
                onClick={() => setOpen({ kind: 'video', index: 0 })}
              >
                <Thumb v={videos[0]} index={0} eventKey={eventKey} />
                <b>{videos[0].title}</b>
                {videos[0].who ? <small>{videos[0].who}</small> : null}
              </button>
              <div className="vid-side">
                {videos.slice(1, 4).map((v, k) => (
                  <button
                    key={v.id}
                    type="button"
                    className="vid"
                    aria-label={t('play', { title: v.title })}
                    onClick={() => setOpen({ kind: 'video', index: k + 1 })}
                  >
                    <Thumb v={v} index={k + 1} eventKey={eventKey} />
                    <span>
                      <b>{v.title}</b>
                      <small>{joinParts([v.who, v.duration], ' · ')}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
            {videos.length > 4 ? (
              <div className="vid-grid" style={{ marginTop: 16 }}>
                {videos.slice(4).map((v, k) => (
                  <button
                    key={v.id}
                    type="button"
                    className="vid"
                    aria-label={t('play', { title: v.title })}
                    onClick={() => setOpen({ kind: 'video', index: k + 4 })}
                  >
                    <Thumb v={v} index={k + 4} eventKey={eventKey} />
                    <b>{v.title}</b>
                    {v.who ? <small>{v.who}</small> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </>
        </SecHead>
      ) : null}

      {gallery.length ? (
        <SecHead
          id="hub-gallery"
          icon="photo"
          title={t('gallery')}
          aside={<small>{t('galleryAside')}</small>}
        >
          <>
            <div
              className="gal-wrap"
              style={{ '--ratio': ratioValue(galleryRatio) } as CSSProperties}
            >
              {shown.map((layout, k) => {
                const offset = batches.slice(0, k).reduce((n, b) => n + b.tiles.length, 0)
                return (
                  <div
                    key={k}
                    className={`gal${layout.mode === 'blocks' ? '' : ` ${layout.mode}`}`}
                  >
                    {layout.tiles.map((tile, j) => {
                      const p = tile.item
                      const i = offset + j
                      return (
                        <button
                          key={p.id}
                          ref={(el) => {
                            tileRefs.current[i] = el
                          }}
                          type="button"
                          style={tileStyle(tile)}
                          aria-label={t('openPhoto', { name: p.caption || p.image?.alt || i + 1 })}
                          onClick={() => setOpen({ kind: 'photo', index: i })}
                        >
                          {/* Photos without a file are left out in src/lib/cms.ts. */}
                          {p.image ? (
                            <MediaImage
                              media={p.image}
                              alt={p.image.alt || p.caption}
                              sizes={tileSizes(tile)}
                            />
                          ) : null}
                          {p.caption ? <span className="cap">{p.caption}</span> : null}
                        </button>
                      )
                    })}
                  </div>
                )
              })}
            </div>
            {left > 0 ? (
              <div className="gal-load">
                <button
                  type="button"
                  className="btn sec"
                  aria-label={t('loadMoreLabel', { count: left })}
                  onClick={loadMore}
                >
                  {t('loadMore')}
                </button>
              </div>
            ) : null}
            <p className="sr" aria-live="polite">
              {announce}
            </p>
            <div className="gal-more">
              <span>{t('galleryCredit', { count: gallery.length })}</span>
            </div>
          </>
        </SecHead>
      ) : null}

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent
          className="media"
          aria-describedby={undefined}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') step(1)
            if (e.key === 'ArrowLeft') step(-1)
          }}
        >
          <div className="media-in">
            <DialogClose className="x" aria-label={t('close')}>
              ×
            </DialogClose>
            <div className="stage">
              {/* Videos without a link and photos without a file are left out in src/lib/cms.ts. */}
              {/* The player only loads here, after the visitor pressed play. */}
              {video && playing ? (
                playing.provider === 'file' ? (
                  <video src={embedSrc(playing)} controls autoPlay playsInline />
                ) : (
                  <iframe
                    key={video.id}
                    src={embedSrc(playing)}
                    title={video.title}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                )
              ) : photo?.image ? (
                // The whole photo, uncropped (object-fit: contain).
                <Image
                  loader={mediaLoader(photo.image)}
                  src={photo.image.url}
                  alt={photo.image.alt || photo.caption}
                  fill
                  sizes="(max-width: 1000px) 100vw, 960px"
                  style={{ objectFit: 'contain' }}
                />
              ) : null}
            </div>
            <div className="meta">
              <div>
                {video || photo?.caption ? (
                  <DialogTitle asChild>
                    <b>{video ? video.title : photo?.caption}</b>
                  </DialogTitle>
                ) : (
                  // No caption: the dialog still needs a name for screen readers.
                  <DialogTitle className="sr">{photo?.image?.alt || t('photo')}</DialogTitle>
                )}
                <small>
                  {joinParts(
                    video
                      ? [video.who, video.duration, eventName]
                      : [
                          t('photoOf', { n: (open?.index ?? 0) + 1, total: gallery.length }),
                          t('credit'),
                          eventName,
                        ],
                    ' · ',
                  )}
                </small>
              </div>
              <div className="nav">
                <button type="button" onClick={() => step(-1)} aria-label={t('previous')}>
                  {t('prev')}
                </button>
                <button type="button" onClick={() => step(1)} aria-label={t('nextLabel')}>
                  {t('next')}
                </button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
