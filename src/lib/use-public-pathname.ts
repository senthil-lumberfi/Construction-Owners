'use client'

import { usePathname } from 'next/navigation'

import { publicPath } from './locale-paths'

/** The current page's public path (/events/x, /ca/provinces/x), see publicPath. */
export function usePublicPathname(): string {
  return publicPath(usePathname())
}
