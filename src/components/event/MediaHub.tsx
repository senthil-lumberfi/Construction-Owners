'use client'

/**
 * "From the event floor" videos and "Media gallery" photos for media partner
 * events (reference `hubHTML` + `openMedia`), sharing one lightbox with
 * prev/next buttons and arrow keys.
 */
import Image from 'next/image'
import { useState, type ReactNode } from 'react'

import { SceneArt } from '@/components/event/SceneArt'
import { UiIcon } from '@/components/icons'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog'
import type { GalleryItem, VideoItem } from '@/lib/types'
import { cn } from '@/lib/utils'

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
        <Image src={v.thumbnail.url} alt="" fill sizes="(max-width: 760px) 100vw, 480px" />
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

export function MediaHub({
  eventKey,
  eventName,
  shortName,
  videos,
  gallery,
}: {
  eventKey: string
  eventName: string
  shortName: string
  videos: VideoItem[]
  gallery: GalleryItem[]
}) {
  const [open, setOpen] = useState<Open>(null)
  const list = open?.kind === 'video' ? videos : gallery
  const step = (d: number) =>
    setOpen((o) => (o ? { ...o, index: (o.index + d + list.length) % list.length } : o))

  const video = open?.kind === 'video' ? videos[open.index] : null
  const photo = open?.kind === 'photo' ? gallery[open.index] : null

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
            <div className="gal">
              {gallery.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  className={cn(p.size === 'wide' && 'w', p.size === 'tall' && 't')}
                  aria-label={`Open photo: ${p.caption}`}
                  onClick={() => setOpen({ kind: 'photo', index: i })}
                >
                  {p.image ? (
                    <Image
                      src={p.image.url}
                      alt={p.image.alt || p.caption}
                      fill
                      sizes="(max-width: 760px) 50vw, 300px"
                    />
                  ) : (
                    <span className="bg">
                      <SceneArt index={i} id={`${eventKey}-p`} />
                    </span>
                  )}
                  <span className="cap">{p.caption}</span>
                </button>
              ))}
            </div>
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
                  <Image
                    src={photo.image.url}
                    alt={photo.image.alt || photo.caption}
                    fill
                    sizes="960px"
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
