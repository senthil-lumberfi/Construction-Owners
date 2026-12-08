/**
 * Homepage ads (Homepage → Home banners). The homepage's banner spot shows only these:
 * the browser picks one on each page load, weighted, like the site-wide Banners
 * (src/lib/banners.ts, src/components/banners). With none live for a screen size, the
 * spot falls back to a site-wide banner when Home settings allows it. Same fields as
 * Banners, including Canada wording and "Available in": each site rotates the Home
 * banners available in its country. Labels and help text live in src/admin-help.ts.
 */
import type { CollectionConfig } from 'payload'

import { BANNER_COLUMNS, bannerFields } from './Banners'
import { GROUP, anyone, revalidateAfterChange, revalidateAfterDelete, staffOnly } from './shared'

export const HomeBanners: CollectionConfig = {
  slug: 'home-banners',
  labels: { singular: 'Home banner', plural: 'Home banners' },
  access: { read: anyone, create: staffOnly, update: staffOnly, delete: staffOnly },
  admin: {
    group: GROUP.homepage,
    useAsTitle: 'name',
    defaultColumns: BANNER_COLUMNS,
  },
  defaultSort: 'name',
  fields: bannerFields({
    wide: 'desktopImage',
    narrow: 'mobileImage',
    requiredMessage: 'Upload the desktop image.',
  }),
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
}
