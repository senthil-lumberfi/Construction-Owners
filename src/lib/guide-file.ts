/**
 * Event planning guide (live site `guideHTML`): a self-contained HTML file the
 * visitor downloads from the event page. Phase 3 replaces it with the PDF (§7b);
 * the copy stays the same. Client-safe.
 */
import { range } from './dates'
import { place } from './format'
import type { Event, Sponsor } from './types'

const esc = (v: unknown) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )

const STYLE =
  'body{font-family:Arial,Helvetica,sans-serif;color:#1A252B;max-width:760px;margin:40px auto;padding:0 24px;line-height:1.55}h1{font-size:34px;line-height:1.1;margin:6px 0 8px}h2{font-size:18px;border-top:2px solid #1A252B;padding-top:10px;margin-top:32px}.k{color:#56636B}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:8px 0;border-bottom:1px solid #D2D7D9;vertical-align:top}th{width:190px;color:#56636B;font-weight:600}li{margin:6px 0}.box{border:1px solid #D2D7D9;border-radius:8px;padding:14px 16px;margin-top:28px;background:#F3F4F1}.ad{background:#13233A;color:#F3F6F8;border-radius:8px;padding:16px 18px;margin-top:32px}.ad a{color:#F2B705}@media print{.ad{border:1px solid #13233A}}'

function host(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export function guideFilename(event: Pick<Event, 'slug'>): string {
  return `${event.slug}-guide-2027.html`
}

export function guideHTML({
  event: ev,
  related,
  sponsor,
  preparedFor,
}: {
  event: Event
  /** Same-segment events (up to 4). */
  related: Event[]
  sponsor: Sponsor | null
  preparedFor: string | null
}): string {
  const row = (k: string, v: string | null | undefined) =>
    v ? `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>` : ''
  const where = ev.venue ? `${ev.venue}, ${place(ev)}` : place(ev)
  const nearVenue = ev.venue ?? ev.city.name
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(ev.name)}: event guide</title>
<style>${STYLE}</style></head><body>
<div class="k">Construction Owners Events Hub 2027: event guide</div>
<h1>${esc(ev.name)}</h1>
<div style="font-size:18px">${esc(range(ev))}<br>${esc(where)}</div>
${ev.datesConfirmed ? '' : `<div class="box">These dates come from a third-party listing. Confirm them with ${esc(ev.organizer)} before booking travel.</div>`}
<h2>About the event</h2><p>${esc(ev.about)}</p>
<h2>At a glance</h2><table>${row('Organizer', ev.organizer)}${row('Format', ev.format)}${row('Trade focus', ev.tradeFocus)}${row('Who attends', ev.audience)}${row('Exhibit floor', ev.exhibitFloor)}${row('Labor model', ev.laborModel === 'n/a' ? '' : ev.laborModel)}${row('Website', ev.websiteUrl)}</table>
<h2>Before you go</h2><ol>
<li>Register early. Association events often close discounted rates two to three months out.</li>
<li>Book a hotel inside the event’s room block near ${esc(nearVenue)}. Blocks sell out first.</li>
<li>Pick the five or six sessions that match a problem you’re solving this year, not just the keynote.</li>
<li>List the exhibitors and peers you want to meet and send a note a week ahead to fix a time.</li>
<li>Bring your crew size, payroll setup and current software list. Vendors give better answers with real numbers.</li>
</ol>
<h2>After the event</h2><ol>
<li>Write down the three ideas you’ll act on within 30 days and who owns each.</li>
<li>Follow up with every contact within a week while the conversation is fresh.</li>
</ol>
${related.length ? `<h2>Similar events in 2027</h2><ul>${related.map((r) => `<li><b>${esc(r.name)}</b>: ${esc(range(r))}, ${esc(place(r))}</li>`).join('')}</ul>` : ''}
${sponsor ? `<div class="ad"><b>Sponsored by ${esc(sponsor.name)}.</b> ${esc(sponsor.body)} <a href="${esc(sponsor.url)}">${esc(host(sponsor.url))}</a></div>` : ''}
<p class="k" style="margin-top:28px;font-size:13px">Prepared for ${esc(preparedFor || 'you')} by ConstructionOwners.com. Details can change; check the organizer’s site for the latest.</p>
</body></html>`
}
