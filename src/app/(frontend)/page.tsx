import Image from 'next/image'

import { CoMark, SEGMENT_ICON_KEYS, SegmentIcon, UiIcon, UI_ICON_KEYS } from '@/components/icons'

/**
 * Phase 1 step 1 placeholder: proves the design tokens, Archivo width axis,
 * icons and logos are wired up. Replaced by the real home page in step 3.
 */
export default function HomePage() {
  return (
    <div className="wrap" style={{ padding: '48px 24px' }}>
      <Image
        src="/brand/logo-full.png"
        alt="Construction Owners"
        width={173}
        height={48}
        priority
      />
      <h1 className="display" style={{ fontSize: 'clamp(40px,6vw,66px)', marginTop: 24 }}>
        Find the construction events worth the trip
      </h1>
      <p className="muted">Design system check: tokens, font, icons and logos.</p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '20px 0' }}>
        <button className="btn pri">I&apos;m going</button>
        <button className="btn going">✓ Going</button>
        <button className="btn sec">Download event guide</button>
        <span className="chip partner">
          <UiIcon name="mic" />
          Construction Owners media partner
        </span>
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {SEGMENT_ICON_KEYS.map((k) => (
          <span key={k} className="seg-card" style={{ ['--seg' as string]: `var(--c-${k})` }}>
            <span className={`ic${k === 'electrical' ? ' light' : ''}`}>
              <SegmentIcon name={k} />
            </span>
            <b>{k}</b>
          </span>
        ))}
      </div>
      <div className="text-brand" style={{ display: 'flex', gap: 12, marginTop: 20 }}>
        {UI_ICON_KEYS.map((k) => (
          <UiIcon key={k} name={k} width={24} height={24} />
        ))}
        <CoMark />
      </div>
    </div>
  )
}
