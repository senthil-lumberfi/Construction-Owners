/**
 * "How Canada works": a short note above the admin dashboard. The full guide for
 * editors is docs/localization.md.
 */
import styles from './HowCanadaWorks.module.css'

export function HowCanadaWorks() {
  return (
    <section className={styles.box} aria-labelledby="how-canada-works">
      <h2 id="how-canada-works" className={styles.title}>
        How Canada works
      </h2>
      <ul className={styles.list}>
        <li>
          <strong>Available in</strong> (in each item’s sidebar) picks the sites that show it:
          United States, Canada or both. The Canada site lives under <code>/ca</code>.
        </li>
        <li>
          <strong>The locale switcher</strong> at the top of the editor changes which country’s text
          you’re editing. Everything else (dates, venue, images, links, status) is shared by both
          countries.
        </li>
        <li>
          <strong>Inherited from US</strong> under a Canada field means it shows the US text and
          follows later US edits. Type in it and it becomes <strong>Edited for Canada</strong>.{' '}
          <strong>Reset to US</strong> makes it inherit again.
        </li>
        <li>
          <strong>Different dates or venue in Canada?</strong> That’s a separate Canada-only event:
          open the US event and use <strong>Duplicate as Canada event</strong> in the sidebar.
        </li>
      </ul>
    </section>
  )
}
