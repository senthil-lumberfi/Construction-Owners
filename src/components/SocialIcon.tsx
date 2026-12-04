/**
 * Simple line icons for the footer social links, drawn in the same style as the
 * site's UI icons (24px grid, 2px stroke). Shared component: no hooks.
 */
import type { ReactNode } from 'react'

import type { SocialNetwork } from '@/lib/social'

const PATHS: Record<SocialNetwork, ReactNode> = {
  linkedin: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M8 10.5V17M8 7.5v.01M12 17v-6.5M12 13.5c0-1.7 1.1-3 2.6-3S17 11.5 17 13.2V17" />
    </>
  ),
  x: <path d="M4 4l16 16M20 4L4 20" />,
  facebook: (
    <path d="M14.5 21v-7.5h2.5l.5-3h-3V8.8c0-.9.4-1.6 1.7-1.6H18V4.4c-.5-.1-1.5-.2-2.6-.2-2.6 0-4.2 1.5-4.2 4.3v2h-2.7v3h2.7V21" />
  ),
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.2 6.8v.01" />
    </>
  ),
  youtube: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10.5 9.5v5l4.5-2.5z" />
    </>
  ),
}

export function SocialIcon({ network }: { network: SocialNetwork }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[network]}
    </svg>
  )
}
