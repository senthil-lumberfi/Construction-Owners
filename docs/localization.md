# United States and Canada sites

The website now has two country sites that share one admin:

- **United States**: the site as it was, at the same addresses (for example `/events/world-of-concrete`).
- **Canada**: the same site under `/ca` (for example `/ca/events/world-of-concrete`).

Both are in English. Each event, segment, guide, state or province, city, banner, home banner and page can be shown on the US site, the Canada site or both, and can have its own Canada wording, address and search-engine text.

## Choosing which sites show an item

Every item has **Available in** in the right-hand sidebar of the editor. Tick **United States**, **Canada** or both.

- New items start with both ticked. Existing items were set to United States only, so the US site looks exactly as before.
- An item that isn't available on a site isn't listed there anywhere: lists, the homepage, the calendar, month, segment, state and city pages, guides, related events, the footer, search, the sitemap and the banner rotations (site-wide and homepage).
- If someone opens its address on the other site, they see a "Page not found" page that says _"This is listed on our US site"_ (or _Canada site_), with a link.
- An item available in one country only opens in that country's text when you open it in the admin.

## Admin lists

The lists of Events, Segments, Guides, States and provinces, Cities, Banners and Pages follow the **Locale** switch at the top of the admin:

- **United States** lists only the items available in the US; **Canada** only the items available in Canada. Above each list, **Show all countries** lists everything; it is remembered on that browser, per list, until it's unticked.
- In Canada, a name (or slug or other text column) that Canada leaves empty shows the US text with a small "(US text)" after it, instead of "<No Event name>".
- Search matches the name as shown: in Canada, the Canada name, or the US name where Canada uses the US one.

This only changes the admin lists; the sites and what's saved are unchanged (src/plugins/admin-locale-lists.ts).

## Editing the Canada text

1. Open the item.
2. Use the **locale switcher** at the top of the editor to change from **United States** to **Canada**.
3. Edit the text and save or publish as usual.

Under each Canada field you'll see one of two tags:

- **Inherited from US**: the field shows the US text. It follows later changes to the US text automatically. Most Canada fields stay like this.
- **Edited for Canada**: you've typed something different for Canada. Later US changes don't affect it.

**Reset to US** next to an edited field puts it back to inheriting the US text.

Only wording is per country: titles, descriptions, button labels, section titles, image alt text and captions, addresses (slugs) and search-engine text. On events that includes the Timing note (shown with "Dates to be announced"); event type names (Content → Event types) can also be worded for Canada. Everything else (dates, venue, city, segments, event type, images, links, status, featured settings, a segment's "Show on homepage") is shared by both countries. See "Different dates or venue in Canada" below.

**Prices, measurements and spelling aren't converted automatically.** In Canada text, give prices in Canadian dollars (CAD), measurements in metric (km, m², °C) and use Canadian spelling (centre, colour, labour). The site's own fixed wording (buttons, menus, messages) already uses Canadian spelling on the Canada site.

## Canada-only items

For an item available in Canada only, the Canada fields are the required ones and the US fields can stay empty. The admin opens it in Canada automatically.

## Different dates or venue in Canada

Because dates and venue are shared, a Canada edition with different dates or a different venue is a **separate Canada-only event**:

1. Open the US event and save any changes.
2. In the sidebar, click **Duplicate as Canada event**.
3. A new **draft** opens in the Canada locale. It has the US text, is available in Canada only, and has the address `<US address>-canada`.
4. Change the dates, venue, city and province, and the text, then publish.

The copy doesn't include the photo gallery, RSVPs or alert subscribers (those stay with the original event), and it isn't featured on the homepage until you switch that on.

## Canada addresses (slugs)

- A Canada page uses the same address as the US page until you give it its own. To change it, switch to Canada and edit the slug in the sidebar.
- The same slug can be used on both sites.
- Changing a slug adds a permanent redirect from the old address to the new one **on that site only**. Changing the US slug also moves Canada pages that still use the US slug.

Page addresses use the same words on both sites, except states:

| Page                | US site                   | Canada site                     |
| ------------------- | ------------------------- | ------------------------------- |
| Home                | `/`                       | `/ca`                           |
| Event               | `/events/<slug>`          | `/ca/events/<slug>`             |
| All events          | `/events`                 | `/ca/events`                    |
| Segment             | `/segments/<slug>`        | `/ca/segments/<slug>`           |
| State or province   | `/states/<slug>`          | `/ca/provinces/<slug>`          |
| City                | `/cities/<slug>`          | `/ca/cities/<slug>`             |
| Guide               | `/guides/<slug>`          | `/ca/guides/<slug>`             |
| Month               | `/months/<month>`         | `/ca/months/<month>`            |
| Calendar, My events | `/calendar`, `/my-events` | `/ca/calendar`, `/ca/my-events` |

The 13 Canadian provinces and territories are already in **States and provinces**, set to Canada. Like a state, a province page only appears once it has a published event.

## Sections per country ("Show on")

Optional sections can be hidden on one site, with a United States and a Canada switch for each:

- **Events**, "Sections by country" tab: media hub tiles, news, videos, photo gallery, sponsored banner, related events.
- **Home settings**, "Show sections on": featured events, Top 10 guide, browse by segment, coming up next, sponsored banner, by state and province, by month.
- **SEO defaults**, "Show sections on": the intros on segment, state and province, city, month and guide pages.

A hidden section isn't shown at all, and its tab or homepage tile is left out. Its wording is still edited per country with the locale switcher.

## Header and footer

**Site settings → Navigation & footer** holds the header links, the footer columns, social links, copyright line and bottom links. Every field is per country: in the Canada locale it shows the US value ("Inherited from US") and follows later US edits until it's changed there. Each automatic footer column has a "Show column" switch per country, and only lists items available on that site. Links to pages on the site (starting with /) get `/ca` (and "provinces" for states) on the Canada site automatically.

## Banners

Banners also have **Available in**, and their wording and link can differ in Canada. The banner rotation on each site only uses that site's banners, with that site's text for text ads.

The **homepage banner** (Home settings → Homepage banner) is set per country with the locale switcher, like the rest of Home settings:

- In the Canada locale, every field starts as the US one ("Inherited from US") and follows later US edits. Change "Show on homepage" for Canada to hide the ad or use the site-wide banners there, or change the banner's fields to give `/ca` a banner of its own. "Reset to US" goes back to the US value.
- "Site-wide banners" on `/ca` rotates the Banners available in Canada.

## Links between the two sites

A warning shows under the field when an item links to something that isn't available in the same country, for example a Canada event in a US-only segment or city. The site leaves those links out instead of linking to a page that doesn't exist. Make the linked item available in that country too, or pick another one.

The homepage **quick links** (Home settings, under the search box) work the same way. The Canada site uses the US links until you edit them in Canada. A link to an event, guide, segment, state or province, or city goes to that item's page on each site, with its Canada address if it has one. On a site where the item isn't available, the link is left out. Today most of the US quick links point to US-only guides and cities, so the Canada homepage shows only "See the full calendar" until Canada links are added.

Under every picker and quick link, a warning shows when the chosen item isn't on the site whose text you're editing. In Canada, for example: _"⚠ World of Concrete 2027 isn't on the Canada site, so this is hidden on /ca. Pick a Canadian item or tick Canada on that event."_ The same shows in the US text for Canada-only items. It appears for inherited US picks too, so you can see what Canada leaves out.

**Hero event:** Canada uses the US hero event until you pick its own. If that event isn't on the Canada site, the Canada homepage shows the first featured event that is on it (by featured order) instead, and no hero only if there is none. The US homepage shows no hero when its hero event isn't on the US site.

## Publishing

Publishing publishes **both countries' text together**. There's one draft and one published version per item, not a separate one per country. If the Canada text isn't ready, leave Canada unticked under Available in until it is.

## Visitors, RSVPs and emails

- Visitors are shared by both sites: one person, one email, one profile.
- **My events** lists events from both sites. Each links to its own site, with a small "US" or "Canada" tag when the list has both.
- Confirmation, reminder and update emails use the wording and links of the site where the person said they're going.
- On the Canada site, email alerts and "Send me updates about the events I pick" need a tick in an unticked box: _"Yes, email me updates about Canadian construction events. Unsubscribe any time."_ The time, country and wording are saved with the sign-up. RSVP confirmations and reminders don't need it.
- **Unsubscribing applies to everything**: a person who unsubscribes stops getting emails from both sites.

## Visitors from the other country

- The header has a **US | CA** switch. It goes to the same page on the other site when it exists there, otherwise to that site's homepage, and remembers the choice.
- A visitor whose connection looks Canadian on the US site (or the reverse) sees a bar: _"Visiting from Canada? View the Canada site"_. It's only a suggestion. Nobody is redirected, and closing the bar is remembered.

## Search engines

- Each site's pages carry their own title, description and share image.
- When an item is on both sites, its two pages are linked for Google as the US and Canada versions, so they aren't treated as copies. The sitemap lists both sites.
- Important fields have a tip: _"For better Google results, write Canada-specific text here."_ Pages with exactly the same text on both sites can still rank below pages written for one country.

## Limitations

- **Shared facts.** Dates, venue, city, images, links and status are the same in both countries. A Canada edition with different dates or venue is a separate Canada-only event ("Duplicate as Canada event").
- **Both countries publish together** (see Publishing).
- **One country at a time in the editor.** There's no side-by-side view of the US and Canada text.
- **Duplicate content.** When the US and Canada text are identical, Google may show only one of the two pages.
- **Country detection is approximate.** It's based on the visitor's connection and is only used for the suggestion bar.
- **Currency and units are typed by hand** in the Canada text.
- **Shared visitors.** One profile per email on both sites, and unsubscribing applies to both.
- **Rollback.** Turning the Canada site off after launch needs a database restore, not just a code change, because the launch moves the existing text into the US version.

## Legal notes (not legal advice)

Please check these with your legal adviser before launching the Canada site.

- **Canada's anti-spam law (CASL).** Marketing emails to people in Canada need clear consent. The Canada site asks for it with an unticked box and records when, from which country and with which wording it was given. Every email names the sender, includes the postal address from SEO defaults and has a working unsubscribe link.
- **Canadian privacy law (PIPEDA).** Update the privacy policy to cover Canadian visitors: what is collected, why, how long it's kept, and that it's stored and processed outside Canada.
- **Quebec.** Quebec's French-language rules (the Charter of the French Language) may require French versions if you target Quebec. A French Canada (fr-CA) version can be added later.
