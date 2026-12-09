/**
 * Insights admin view at /admin/insights (spec §7g): going counts per event by role
 * and company size, guide downloads, subscribers and removals from My events by
 * reason, filterable by segment and month, with a CSV export. Admins and editors only.
 */
import { DefaultTemplate } from '@payloadcms/next/templates'
import type { AdminViewServerProps } from 'payload'

import { CANCEL_REASON_KEYS, CANCEL_REASONS, ROLE_PLURALS, ROLES, SIZES } from '@/data/options'
import { DATES_TBA, range } from '@/lib/dates'
import { MONTH_OPTIONS, getInsights, parseInsightsFilters } from '@/lib/insights'

const th: React.CSSProperties = {
  textAlign: 'left',
  padding: '8px 10px',
  borderBottom: '1px solid var(--theme-elevation-150)',
  fontWeight: 600,
  whiteSpace: 'nowrap',
  position: 'sticky',
  top: 0,
  background: 'var(--theme-bg)',
}
const td: React.CSSProperties = {
  padding: '8px 10px',
  borderBottom: '1px solid var(--theme-elevation-100)',
  verticalAlign: 'top',
}
const num: React.CSSProperties = { ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }
const group: React.CSSProperties = {
  ...th,
  textAlign: 'center',
  borderBottom: '1px solid var(--theme-elevation-150)',
  color: 'var(--theme-elevation-600)',
}

/** Reason breakdown for one event, most first: "Dates 2 · Travel 1". */
function reasonList(by: Record<string, number>) {
  return CANCEL_REASON_KEYS.filter((k) => by[k] > 0)
    .sort((a, b) => by[b] - by[a])
    .map((k) => `${REASON_SHORT[k]} ${by[k]}`)
    .join(' · ')
}

const REASON_SHORT: Record<string, string> = {
  'not-attending': 'Not attending',
  dates: 'Dates',
  travel: 'Travel',
  mistake: 'Mistake',
  'prefer-not': 'Not said',
  other: 'Other',
}

const ROLE_SHORT: Record<string, string> = {
  'Owner or CEO': 'Owners',
  'CFO or controller': 'CFOs',
  'Operations or field leader': 'Ops',
  'Payroll or HR': 'Payroll/HR',
  'Project manager': 'PMs',
  'Vendor or partner': 'Vendors',
  Other: 'Other',
}

export default async function InsightsView(props: AdminViewServerProps) {
  const { initPageResult, params, searchParams } = props
  const { req, permissions, visibleEntities, locale } = initPageResult
  const role = (req.user as { role?: string } | null)?.role
  const allowed = role === 'admin' || role === 'editor'

  const filters = parseInsightsFilters(searchParams)
  const data = allowed ? await getInsights(req.payload, filters) : null
  const qs = new URLSearchParams()
  if (filters.segment) qs.set('segment', filters.segment)
  if (filters.month) qs.set('month', String(filters.month))

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      searchParams={searchParams}
      user={req.user ?? undefined}
      visibleEntities={visibleEntities}
    >
      <div className="gutter--left gutter--right" style={{ paddingTop: 24, paddingBottom: 48 }}>
        <h1 style={{ marginBottom: 6 }}>Insights</h1>
        {!data ? (
          <p>You need an admin or editor account to see insights.</p>
        ) : (
          <>
            <p style={{ color: 'var(--theme-elevation-600)', marginBottom: 20 }}>
              Who’s going to each published event, by role and company size, plus planning guide
              downloads, active email alerts, and how many people removed each event from My events
              and why. Visitor names stay in the Leads collections.
            </p>
            <form
              method="get"
              style={{
                display: 'flex',
                gap: 12,
                flexWrap: 'wrap',
                alignItems: 'end',
                marginBottom: 20,
              }}
            >
              <label style={{ display: 'grid', gap: 4 }}>
                <span>Segment</span>
                <select
                  name="segment"
                  defaultValue={filters.segment ?? ''}
                  style={{ padding: '6px 8px' }}
                >
                  <option value="">All segments</option>
                  {data.segments.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                <span>Month</span>
                <select
                  name="month"
                  defaultValue={filters.month ?? ''}
                  style={{ padding: '6px 8px' }}
                >
                  <option value="">All months</option>
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                className="btn btn--style-secondary btn--size-small"
                style={{ margin: 0 }}
              >
                Apply
              </button>
              <a
                className="btn btn--style-primary btn--size-small"
                style={{ margin: 0 }}
                href={`/api/insights/csv${qs.size ? `?${qs}` : ''}`}
              >
                Export CSV
              </a>
            </form>
            <p style={{ marginBottom: 12 }}>
              <strong>{data.rows.length}</strong> events · <strong>{data.totals.going}</strong>{' '}
              going · <strong>{data.totals.downloads}</strong> guide downloads ·{' '}
              <strong>{data.totals.subscribers}</strong> subscribers ·{' '}
              <strong>{data.totals.removed}</strong> removed
              {data.totals.removed ? ` (${reasonList(data.totals.removedBy)})` : ''}
            </p>
            <div
              style={{
                overflowX: 'auto',
                border: '1px solid var(--theme-elevation-100)',
                borderRadius: 4,
              }}
            >
              <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>
                <thead>
                  <tr>
                    <th style={th} rowSpan={2}>
                      Event
                    </th>
                    <th style={th} rowSpan={2}>
                      Going
                    </th>
                    <th style={group} colSpan={ROLES.length}>
                      By role
                    </th>
                    <th style={group} colSpan={SIZES.length}>
                      By field employees
                    </th>
                    <th style={th} rowSpan={2}>
                      Guides
                    </th>
                    <th style={th} rowSpan={2}>
                      Subscribers
                    </th>
                    <th
                      style={th}
                      rowSpan={2}
                      title={`Removed from My events. Reasons: ${CANCEL_REASON_KEYS.map((k) => CANCEL_REASONS[k]).join(', ')}`}
                    >
                      Removed (reasons)
                    </th>
                  </tr>
                  <tr>
                    {ROLES.map((r) => (
                      <th key={r} style={{ ...th, textAlign: 'right' }} title={ROLE_PLURALS[r]}>
                        {ROLE_SHORT[r]}
                      </th>
                    ))}
                    {SIZES.map((s) => (
                      <th key={s} style={{ ...th, textAlign: 'right' }}>
                        {s === 'Prefer not to say' ? 'N/A' : s}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.id}>
                      <td style={td}>
                        <a href={`/admin/collections/events/${r.id}`}>{r.name}</a>
                        <div style={{ color: 'var(--theme-elevation-500)' }}>
                          {r.startDate
                            ? range({ startDate: r.startDate, endDate: r.startDate })
                            : DATES_TBA}{' '}
                          · {r.segment}
                        </div>
                      </td>
                      <td style={{ ...num, fontWeight: 600 }}>{r.going}</td>
                      {ROLES.map((k) => (
                        <td key={k} style={num}>
                          {r.byRole[k] || ''}
                        </td>
                      ))}
                      {SIZES.map((k) => (
                        <td key={k} style={num}>
                          {r.bySize[k] || ''}
                        </td>
                      ))}
                      <td style={num}>{r.downloads || ''}</td>
                      <td style={num}>{r.subscribers || ''}</td>
                      <td style={{ ...td, whiteSpace: 'nowrap' }}>
                        {r.removed ? (
                          <>
                            <strong>{r.removed}</strong>{' '}
                            <span style={{ color: 'var(--theme-elevation-500)' }}>
                              {reasonList(r.removedBy)}
                            </span>
                          </>
                        ) : (
                          ''
                        )}
                      </td>
                    </tr>
                  ))}
                  {!data.rows.length ? (
                    <tr>
                      <td style={td} colSpan={5 + ROLES.length + SIZES.length}>
                        No published events match these filters.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </DefaultTemplate>
  )
}
