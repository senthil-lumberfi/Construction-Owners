/**
 * Events sidebar, under "Media partner type" while it isn't "Media partner": says
 * where the hidden Media hub tab comes from (src/collections/Events.ts, isPartner).
 */
export function PartnerHubNote() {
  return (
    <p
      style={{
        margin: '-8px 0 var(--spacing-field, 24px)',
        fontSize: 13,
        lineHeight: 1.4,
        color: 'var(--theme-elevation-500)',
      }}
    >
      The Media hub tab (news, videos, photos) appears when this is set to Media partner. Content
      already added is kept if you switch away.
    </p>
  )
}
