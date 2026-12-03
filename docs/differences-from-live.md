# Intentional differences from the live site

The visual reference is the live site, <https://co-events-2027.netlify.app/>, saved as `design/reference-live.html`. Pages follow it exactly unless they're listed here.

## Pages and layout

1. **Real page addresses instead of `#` links**, as the spec requires: `/events/<slug>`, `/states/nevada`, `/cities/las-vegas` and so on. Old addresses keep working through 301 redirects when a URL slug changes.
2. **Media partner events** (`Media partner type` = Media partner; currently SRC Convention 2027):
   - The event page adds the partner banner, a sticky section nav, the news feed, interview videos, a photo gallery with a lightbox, partner wording in the email box and a "Media partner" row in "At a glance".
   - On the calendar, the event's bar gets a navy double ring with an orange star, and the legend gets a matching entry.
   - Events that aren't media partners look exactly like live.
3. **My events** adds an "Add to my calendar (.ics)" button above the table. The list is saved on the server for the visitor, so live's "Your list is saved on this device only" note isn't shown.
4. **404 page**: live has none, so there's a short one in the live page style.
5. **All events**:
   - Search also matches the venue and segment name.
   - Filters stay in the URL, so a filtered view can be shared. Search engines are pointed at `/events`.
   - Unknown filter values in the URL are ignored.
6. **"1 event"**: a count of one reads "1 event", where live would say "1 events".
7. **Insights link** in the header: hidden for visitors and shown to people signed in to the admin.
8. **"Explore by segment" icons are white** (navy on Electrical's light yellow). On live they render muted grey (#5B6676) because `.seg-tile span` (specificity 0,1,1) overrides `.seg-ic { color: #fff }` (0,1,0). The rule is now scoped as `.seg-tile .seg-ic` (0,2,0), with a `.light` modifier for light segment colours.
9. **Poster month labels are white** (navy on light segment colours) in the homepage "Coming up next" list and the event page "More … events" list. On live, `.urow span` and `.rel span` (0,1,1) turn the month label, and the faint background icon, muted grey there. `.poster .pd .mo` and `.poster .ic` now set `color: inherit`, so both follow the poster's colour. The icon keeps its low opacity (0.17).
10. **Only real attendance numbers.** When no one has said they're going, the event page has no "Who's going" box (live shows "No one yet…"), and list rows show just the "I'm going" button (live shows "Be the first to say you're going"). From one person up, the count and role breakdown show as on live. Events can also carry the organizer's own figure in a new "Expected attendance" field (for example "12,000+ attendees"), shown in the sidebar box even before anyone says they're going. It's filled in for SRC Convention, Canadian Concrete Expo, FENCETECH and Payroll University, using the figures in their listing text. On tablets, when the box is hidden, the sponsored card moves up beside the poster.
11. **Side gutters at every width.** On live, `.page { padding: 32px 0 56px }` comes after `.wrap` and resets its side padding to 0. On All events, Calendar, My events, the state, city, segment, month and guide pages, the 404 and Unsubscribe, content touches the screen edges between about 641px and 1250px. Those pages also lose their top and bottom spacing on phones. `.wrap` is now 1264px max with 32px side padding (24px below 1024px, 16px on phones), so content is 1200px wide on large screens. `.page` now sets only top and bottom padding. The header, footer, home page and event pages used to be 1152px wide (24px padding inside 1200px). They're now 1200px too, so every page lines up.
12. **Removing an event asks first.** On live, clicking “You’re going ✓” (or Remove in My events) removes the event straight away. Here it opens a “Remove … from My events?” dialog with a required reason (“Other” adds a short note, up to 200 characters), with “Keep it” focused and Escape meaning Keep it. Removing deletes the RSVP, so attendee reminders and update emails for that event stop; a separate email alert for the event keeps working. The reason is saved in the admin’s RSVP cancellations list, shown in Insights and the CSV export. A toast, “Removed from your events”, offers Undo for about 6 seconds (longer while it’s hovered or focused), which restores the RSVP and deletes the cancellation record.

## Features live doesn't have

13. **Planning guide** downloads as a PDF built on the server; live saves an HTML file. When the venue is still to be announced, the location shows the city once (live prints "Irving, TX, Irving, TX").
14. **Emails**: RSVP confirmation, alerts confirmation, reminders 14 and 2 days before, and update emails when a published event's dates, venue, city or status change. Each has an unsubscribe link that opens a confirm page at `/unsubscribe`.
15. **Search and sharing**: page titles and descriptions from Payload, structured data, `/sitemap.xml`, `/robots.txt`, and an automatic share image for each event.

## Notes on the visual comparison

- **Text-edge rendering**: Chrome draws font edges slightly differently between the two sites. This is ignored in pixel comparisons.
- **Netlify toolbar**: removed from the saved reference copy before comparing.
