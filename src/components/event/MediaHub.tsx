'use client'

/**
 * "From the event floor" videos and "Media gallery" photos for media partner
 * events (reference `hubHTML` + `openMedia`), sharing one lightbox with
 * prev/next buttons and arrow keys.
 */
import Image from 'next/image'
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
import { focalPosition, mediaLoader } from '@/lib/media'
import type { GalleryItem, MediaRef, VideoItem } from '@/lib/types'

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

function Thumb({ v, index, eventKey }: { v: VideoItem; index: number; eventKey: string }) {
  return (
    <span className="th">
      {v.thumbnail ? (
        <MediaImage media={v.thumbnail} alt="" sizes="(max-width: 760px) 100vw, 480px" />
      ) : (
        <span className="bg">
          <SceneArt index={index + 3} id={`${eventKey}-v`} />
        </span>
      )}
      <span className="lbl">Interview</span>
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
  shortName,
  videos,
  gallery,
  galleryRatio,
  galleryPaging,
}: {
  eventKey: string
  eventName: string
  shortName: string
  videos: VideoItem[]
  gallery: GalleryItem[]
  /** Site settings → "Gallery aspect ratio"; every tile has this shape. */
  galleryRatio: GalleryRatio
  /** Site settings: photos shown first, and added per "Load more" click. */
  galleryPaging: { initial: number; batch: number }
}) {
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
    setAnnounce(`${added} more photo${added === 1 ? '' : 's'} loaded`)
  }
  const list = open?.kind === 'video' ? videos : photos
  const step = (d: number) =>
    setOpen((o) => (o ? { ...o, index: (o.index + d + list.length) % list.length } : o))

  const video = open?.kind === 'video' ? videos[open.index] : null
  const photo = open?.kind === 'photo' ? photos[open.index] : null

  return (
    <>
      <SecHead
        id="hub-floor"
        icon="video"
        title="From the event floor"
        aside={<small>On-site interviews by Construction Owners</small>}
      >
        {videos.length ? (
          <>
            <div className="vid-grid feature">
              <button
                type="button"
                className="vid"
                onClick={() => setOpen({ kind: 'video', index: 0 })}
              >
                <Thumb v={videos[0]} index={0} eventKey={eventKey} />
                <b>{videos[0].title}</b>
                <small>{videos[0].who}</small>
              </button>
              <div className="vid-side">
                {videos.slice(1, 4).map((v, k) => (
                  <button
                    key={v.id}
                    type="button"
                    className="vid"
                    onClick={() => setOpen({ kind: 'video', index: k + 1 })}
                  >
                    <Thumb v={v} index={k + 1} eventKey={eventKey} />
                    <span>
                      <b>{v.title}</b>
                      <small>
                        {v.who}
                        {v.duration ? ` · ${v.duration}` : ''}
                      </small>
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
                    onClick={() => setOpen({ kind: 'video', index: k + 4 })}
                  >
                    <Thumb v={v} index={k + 4} eventKey={eventKey} />
                    <b>{v.title}</b>
                    <small>{v.who}</small>
                  </button>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <div className="empty">On-site interviews will appear here during the event.</div>
        )}
      </SecHead>

      <SecHead
        id="hub-gallery"
        icon="photo"
        title="Media gallery"
        aside={<small>Select a photo to enlarge</small>}
      >
        {gallery.length ? (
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
                    {layout.tiles.map((t, j) => {
                      const p = t.item
                      const i = offset + j
                      return (
                        <button
                          key={p.id}
                          ref={(el) => {
                            tileRefs.current[i] = el
                          }}
                          type="button"
                          style={tileStyle(t)}
                          aria-label={`Open photo: ${p.caption}`}
                          onClick={() => setOpen({ kind: 'photo', index: i })}
                        >
                          {p.image ? (
                            <MediaImage
                              media={p.image}
                              alt={p.image.alt || p.caption}
                              sizes={tileSizes(t)}
                            />
                          ) : (
                            <span className="bg">
                              <SceneArt index={i} id={`${eventKey}-p`} />
                            </span>
                          )}
                          <span className="cap">{p.caption}</span>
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
                  aria-label={`Load more photos (${left} more)`}
                  onClick={loadMore}
                >
                  Load more
                </button>
              </div>
            ) : null}
            <p className="sr" aria-live="polite">
              {announce}
            </p>
            <div className="gal-more">
              <span>{gallery.length} photos · Photos by Construction Owners</span>
            </div>
          </>
        ) : (
          <div className="empty">Photos from the floor will appear here during the event.</div>
        )}
      </SecHead>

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
            <DialogClose className="x" aria-label="Close">
              ×
            </DialogClose>
            <div className="stage">
              {video ? (
                video.embedUrl ? (
                  /\.mp4($|\?)/.test(video.embedUrl) ? (
                    <video src={video.embedUrl} controls autoPlay playsInline />
                  ) : (
                    <iframe
                      src={video.embedUrl}
                      title={video.title}
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                    />
                  )
                ) : (
                  <>
                    <SceneArt index={(open?.index ?? 0) + 3} id={`${eventKey}-lb`} />
                    <div className="soon">
                      <div>
                        <b>Interview video coming soon</b>
                        <span>
                          This interview publishes once it’s recorded on the floor at {shortName}.
                        </span>
                      </div>
                    </div>
                  </>
                )
              ) : photo ? (
                photo.image ? (
                  // The whole photo, uncropped (object-fit: contain).
                  <Image
                    loader={mediaLoader(photo.image)}
                    src={photo.image.url}
                    alt={photo.image.alt || photo.caption}
                    fill
                    sizes="(max-width: 1000px) 100vw, 960px"
                    style={{ objectFit: 'contain' }}
                  />
                ) : (
                  <SceneArt index={open?.index ?? 0} id={`${eventKey}-lbp`} />
                )
              ) : null}
            </div>
            <div className="meta">
              <div>
                <DialogTitle asChild>
                  <b>{video ? video.title : photo?.caption}</b>
                </DialogTitle>
                <small>
                  {video
                    ? `${video.who}${video.duration ? ` · ${video.duration}` : ''}`
                    : `Photo ${(open?.index ?? 0) + 1} of ${gallery.length} · Construction Owners`}{' '}
                  · {eventName}
                </small>
              </div>
              <div className="nav">
                <button type="button" onClick={() => step(-1)} aria-label="Previous">
                  ← Prev
                </button>
                <button type="button" onClick={() => step(1)} aria-label="Next">
                  Next →
                </button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
