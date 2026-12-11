/**
 * "Run an event" block: a heading and up to two cards for event organizers (list an
 * event; media partnership). Content and the hide-empty rules: src/lib/run-event.ts.
 * Reusable, but rendered on the homepage only (last, above the footer). Shared
 * component: no hooks.
 */
import Link from 'next/link'

import type { RunEventBlock as Block } from '@/lib/run-event'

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
          <div key={c.key} className="box run-ev-card">
            {c.title || c.badge ? (
              <h3>
                {c.title}
                {c.badge ? <span className="run-ev-badge">{c.badge}</span> : null}
              </h3>
            ) : null}
            {c.text ? <p>{c.text}</p> : null}
            {c.button ? (
              c.button.external ? (
                <a className={`btn ${c.key === 'list' ? 'pri' : 'sec'}`} href={c.button.href}>
                  {c.button.label}
                </a>
              ) : (
                <Link className={`btn ${c.key === 'list' ? 'pri' : 'sec'}`} href={c.button.href}>
                  {c.button.label}
                </Link>
              )
            ) : null}
          </div>
        ))}
      </div>
    </section>
  )
}
