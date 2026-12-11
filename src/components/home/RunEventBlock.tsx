/**
 * "Run an event" block: a heading and up to two cards for event organizers (list an
 * event; media partnership), in the cream look of the text-ad banner. Content and
 * the hide-empty rules: src/lib/run-event.ts. Each button is a link, or opens a
 * HubSpot form in a popup (./HubSpotFormButton). Reusable, but rendered on the
 * homepage only (right below Featured events). Shared component: no hooks.
 */
import Link from 'next/link'

import type { RunEventBlock as Block, RunEventCard } from '@/lib/run-event'

import { HubSpotFormButton } from './HubSpotFormButton'

function CardButton({ card }: { card: RunEventCard }) {
  const b = card.button
  if (!b) return null
  if (b.kind === 'hubspot') {
    return (
      <HubSpotFormButton
        className="btn"
        label={b.label}
        title={card.title}
        portalId={b.portalId}
        formId={b.formId}
        region={b.region}
      />
    )
  }
  // Other sites open in a new tab; pages on this site in the same one.
  return b.external ? (
    <a className="btn" href={b.href} target="_blank" rel="noopener">
      {b.label}
    </a>
  ) : (
    <Link className="btn" href={b.href}>
      {b.label}
    </Link>
  )
}

export function RunEventBlock({ block }: { block: Block | null }) {
  if (!block) return null
  return (
    <section className="blk run-ev">
      {block.heading ? (
        <div className="sec-h">
          <div>
            <h2 className="display">{block.heading}</h2>
          </div>
        </div>
      ) : null}
      <div className="run-ev-cards">
        {block.cards.map((c) => (
          <div key={c.key} className="run-ev-card">
            {c.title || c.badge ? (
              <h3>
                {c.title}
                {c.badge ? <span className="run-ev-badge">{c.badge}</span> : null}
              </h3>
            ) : null}
            {c.text ? <p>{c.text}</p> : null}
            <CardButton card={c} />
          </div>
        ))}
      </div>
    </section>
  )
}
