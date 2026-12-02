/** "Insights" link at the end of the admin sidebar (spec §4b). */
import Link from 'next/link'

export default function InsightsNavLink() {
  return (
    <div style={{ marginTop: 16 }}>
      <Link className="nav__link" href="/admin/insights" prefetch={false}>
        <span className="nav__link-label">Insights</span>
      </Link>
    </div>
  )
}
