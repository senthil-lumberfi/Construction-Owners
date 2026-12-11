# Intentional differences from the design

The design reference is the client's HTML, `design/reference-ui.html`. Pages use its markup, class names and styles and match it at desktop (1280px) and phone (390px) widths, except for the points below.

## Pages and layout

1. **Real page addresses instead of `#` links**: `/events/<slug>`, `/segments/roofing-and-exteriors`, `/states/nevada`, `/cities/las-vegas`, `/months/january`, `/guides/canada`, `/calendar`, `/my-events`. Old addresses keep working through 301 redirects when a slug changes. Filters on All events stay in the URL, so a filtered view can be shared.
2. **Only real attendance numbers.**
   - List rows show "I’m going" on its own until someone has said they're going. The design shows "Be the first to say you’re going".
   - The event page hides "Who’s going" until then. The design shows "No one yet…".
   - From one person up, the count shows as in the design.
   - Events can also carry the organizer's own figure in an "Expected attendance" field (for example "12,000+ attendees (organizer’s figure)"). It shows in the sidebar box even before anyone has said they're going.
3. **Posters**: a little more space between the month and the day numbers, and no underline under poster links.
4. **Removing an event asks first.** In the design, clicking "✓ Going" removes the event straight away. Here it opens a "Remove … from My events?" dialog that asks for a reason. After removing, a toast offers Undo for a few seconds. The reasons show in Insights and the CSV export.
5. **Calendar**: an event that is both a media partner and on your list shows both marks (the orange double ring and the going colour). In the design, the going outline hides the ring.
6. **Cancelled events** get a "Cancelled" chip, and a notice in the planning guide. The design has no cancelled status.
7. **Email alerts**: after subscribing, the box offers a "Turn off alerts" link.
8. **Profile dialog**: the error message names the first missing or invalid field (for example "Add your name."), not one combined message.
9. **Empty segments are hidden** on the homepage and in the footer, so a new segment only appears once it has a published event.
10. **404 and unsubscribe pages**: the design has neither, so both use the design's page styles.
11. **Header menu**: “Explore” is highlighted only on the homepage. In the design it stays highlighted on every page other than All events, Calendar and My events (event, guide, state, city, segment and month pages).
12. **Media gallery** is a gap-free mosaic: every tile has the same shape (the “Gallery aspect ratio” in SEO defaults, 3:2 by default) in two sizes, small and big (twice as wide and twice as tall). Photos are grouped into a big tile with four small ones (the big tile alternating left and right), two big tiles side by side, or a row of four small, so the grid is always full whatever the count; one photo fills the width and three share one row. On phones big tiles span the width and small ones go in pairs. Editors tick “Highlight” to choose which photos are shown big. The gallery shows 6 photos first, then a “Load more” button adds 6 at a time, each set laid out as its own block (both numbers are in SEO defaults). Tiles crop around each photo's focal point; the larger view shows the whole photo.
13. **Breadcrumbs** start with “Home” and use “›” between steps; the design starts with “Explore” and uses “/”. Each step links to a real page, so there's no Segments, States or Guides step (those pages don't exist): an event shows Home › Events › event name (the design shows Explore / segment), a city shows its state in between, and a month shows Calendar. All events, Calendar and My events have breadcrumbs too, and the homepage has none. On phones the trail stays on one line and long names end in “…”.

## Managed in Payload

These follow the design by default and can be changed by editors:

14. **Featured events** on the homepage come from the "Featured on homepage" switch on each event (with an optional order), not from the media partner setting. One featured event fills the width; two or more show as a grid. A media partner shows the hub tiles; any other event shows its description and a "View event" button.
15. **Homepage wording**: hero title, lede and search placeholder; the Featured section's kicker, title and both subtitles; and every section title and subtitle (Home settings).
16. **Header and footer links** (Site settings → Navigation & footer, per country): the header links (pages on the site or any URL, in any order), the four automatic footer columns (show or hide each, heading, most items, order, items hidden or always shown first; new guides, segments, states and cities appear on their own), custom footer columns, social links, a copyright line and bottom links (Privacy, Terms…). It starts with the design's header and footer. **City tips** (only Las Vegas has one), **numbered guides** (the "Numbered list" switch on a guide) and the **sponsored ad** (Marketing → Banners; on the homepage, Home settings → Homepage banner).
17. **Planning guide** downloads as a PDF built on the server. The design saves an HTML file. Its kicker, "Before you go" list and partner note are in SEO defaults → Planning guide. An event can also have its own uploaded PDF, which is used instead.

## Features the design doesn't have

18. **Emails**:
    - RSVP confirmation and alerts confirmation;
    - reminders 14 and 2 days before an event;
    - update emails when a published event's dates, venue, city or status change.

    Each email has an unsubscribe link.

19. **Search and sharing**: page titles and descriptions from Payload, structured data, `/sitemap.xml`, `/robots.txt` and an automatic share image for each event.
20. **Empty content is hidden**: when a field or list is empty, the whole section that shows it is left out (heading, icon and box included), instead of the design's placeholder lines such as “Venue to be announced”, “Interview video coming soon” or “Photos from the floor will appear here”. Videos without a video link and gallery items without a photo aren't shown, and the event's section tabs and the homepage tiles skip empty sections. In Home settings, a cleared label, intro or subtitle is hidden; a cleared section heading falls back to the design's wording.
21. **Company address** (Site settings) **and social links** (Navigation & footer) appear in the site footer, under the logo, and at the bottom of every email. The design has neither. Each social link shows only when it's set.
22. **Banners** (Marketing → Banners): the design has one sponsored ad. Editors can add any number of banners, either their own image (a wide image, plus an optional image for the event sidebar and phones) or the design's text ad, with start and end dates and a weight from 1 to 5. The banner spots are fixed, where the design has its ad: All events, the segment, state, city, month and guide pages, and the event-page sidebar. Every spot keeps the size of the design's ad. Every live banner rotates through all of them: each page load picks one at random for each spot, a higher weight showing more often, and a page never shows the same banner twice. With no live banners, the spots don't appear. The design's Lumber ad is a text banner. The homepage's one spot (after "Coming up next", where the design has its ad) is set in Home settings → Homepage banner: Hidden, a Custom banner (the same fields as a banner, shown only on the homepage, with optional dates; outside them nothing, or the site-wide rotation if ticked), or Site-wide banners. It starts as a custom copy of the Lumber ad.
23. **RSVPs with more than one email**: “I’m going” always opens the “Tell us who you are” form, filled in with the details last used on this device; the design asks only once. “Not you? Use a different email” clears the form. Each RSVP belongs to the email typed in, and that email alone gets its confirmation, reminders and updates. A device remembers up to five emails: the event button shows “✓ Going (2 emails)” when more than one of them is going, and My events lists the RSVPs for every email, with the email on each row shortened to n***@gmail.com, a filter per email and a “Forget this device” link.
24. **US and Canada sites**: the design has one site. A Canada site now lives under `/ca` (states are called provinces there: `/ca/provinces/ontario`), and items can be on either site or both (see `docs/localization.md`). This adds three things to the pages:
    - a **US | CA switch** in the header (in the phone menu on phones), in the design's header text style, that goes to the same page on the other site when it exists there;
    - a **suggestion bar** above the header for visitors who seem to be in the other country (“Visiting from Canada? View the Canada site”), with a close button. Nobody is redirected;
    - **breadcrumbs per site**: on the Canada site the trail uses the Canada names and `/ca` addresses (Home › Events › event name), and a Canada city shows its province in between. The trail and its structured data otherwise follow item 13.
25. **Events with dates to be announced**: an event can be saved without dates. They are hidden from both sites (lists, counts, home, guides, search, sitemap; their own page is a 404) unless **Show events with dates to be announced** is ticked in SEO defaults (Site settings); off by default. They stay in the admin, where the Events list has a “Dates to be announced” filter, and appear by themselves once both dates are added. When shown, it shows “Dates to be announced” (plus its Timing note, e.g. “Spring 2027”) on its page and cards, a “Dates TBA” poster, and is listed after the dated events (in a “Dates to be announced” group on month-grouped lists). Until it has dates it stays off the calendar, month pages and “Coming up next”, gets no reminder emails or calendar file, and has no Event data for search engines. City and state can also be to be announced: the location then shows the state or province, or “Location to be announced”.
26. **Several segments per event**: the design gives each event one segment. Events can have several, in order: the first sets the colour, icon, tag and calendar row; the event page shows them all, and the event is listed on every one of its segment pages and matches any of them in filters and guides. “Format” is now an editable **Event types** list (Content → Event types). New segments start with a neutral grey and the general icon, and off the homepage: the homepage “Explore by segment” tiles show only segments ticked “Show on homepage” (the original nine).
27. **Event import** (`npm run import:events`): reads the client spreadsheets in data/import, writes a review workbook, and creates or updates events only with `npm run import:events:apply`. See the comment at the top of scripts/import-events.mjs for the rules; segment, event type, event and city mappings are in scripts/import-mappings.mjs.

## Notes on the visual comparison

- **Text edges**: Chrome draws font edges slightly differently between the two pages. This is ignored in pixel comparisons.
- **Content**: the app shows whatever is published in Payload. Any events or segments added after the design was made move the content below them down the page, so compare the layout, not the exact pixel positions.
