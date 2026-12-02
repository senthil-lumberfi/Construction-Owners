/**
 * Icons ported 1:1 from design/reference-ui.html (`ICON`, `UI`, `CO_MARK`).
 * 24×24 stroke icons drawn in currentColor. No icon library (spec §3).
 */
import type { ReactNode, SVGProps } from 'react'

export const SEGMENT_ICON_KEYS = [
  'general',
  'electrical',
  'mechanical',
  'concrete',
  'roofing',
  'civil',
  'interiors',
  'fire',
  'finance',
] as const
export type SegmentIconKey = (typeof SEGMENT_ICON_KEYS)[number]

const SEGMENT_PATHS: Record<SegmentIconKey, ReactNode> = {
  general: (
    <>
      <path d="M5 21V4h10l4 4" />
      <path d="M5 8h14" />
      <path d="M19 8v4" />
      <rect x="17" y="12" width="4" height="3" />
      <path d="M3 21h6" />
    </>
  ),
  electrical: (
    <>
      <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
    </>
  ),
  mechanical: (
    <>
      <circle cx="12" cy="12" r="2" />
      <path d="M12 10c0-4 1-7 4-7 2 0 2 3 0 5l-4 2M14 12c4 0 7 1 7 4 0 2-3 2-5 0l-2-4M12 14c0 4-1 7-4 7-2 0-2-3 0-5l4-2M10 12c-4 0-7-1-7-4 0-2 3-2 5 0l2 4" />
    </>
  ),
  concrete: (
    <>
      <rect x="3" y="4" width="18" height="16" />
      <path d="M3 9h18M3 15h18M9 4v5M15 4v5M6 9v6M12 9v6M18 9v6M9 15v5M15 15v5" />
    </>
  ),
  roofing: (
    <>
      <path d="M3 11 12 4l9 7" />
      <path d="M5 10v10h14V10" />
      <path d="M10 20v-6h4v6" />
    </>
  ),
  civil: (
    <>
      <path d="M10 3h4l5 16H5z" />
      <path d="M8 10h8M7 15h10" />
      <path d="M3 21h18" />
    </>
  ),
  interiors: (
    <>
      <rect x="4" y="3" width="14" height="6" rx="1" />
      <path d="M18 6h2v5h-8v3" />
      <rect x="10" y="14" width="4" height="7" rx="1" />
    </>
  ),
  fire: (
    <>
      <path d="M12 22c4 0 7-3 7-7 0-5-4-7-5-12-2 3-3 5-3 7-1-1-2-2-2-4-2 2-4 5-4 9 0 4 3 7 7 7z" />
      <path d="M12 22c-2 0-3-1.5-3-3.5 0-2 3-4 3-6 0 2 3 4 3 6S14 22 12 22z" />
    </>
  ),
  finance: (
    <>
      <path d="M3 21h18" />
      <path d="M6 17V11M10 17V7M14 17v-4M18 17V5" />
    </>
  ),
}

export const UI_ICON_KEYS = [
  'pin',
  'org',
  'bell',
  'news',
  'video',
  'photo',
  'mic',
  'cal',
  'play',
  'star',
] as const
export type UiIconKey = (typeof UI_ICON_KEYS)[number]

const UI_PATHS: Record<UiIconKey, ReactNode> = {
  pin: (
    <>
      <path d="M12 22s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  org: (
    <>
      <path d="M3 21h18M5 21V8l7-5 7 5v13" />
      <path d="M9 21v-6h6v6M9 11h.01M15 11h.01" />
    </>
  ),
  bell: (
    <>
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10 21a2 2 0 0 0 4 0" />
    </>
  ),
  news: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 8h10M7 12h10M7 16h6" />
    </>
  ),
  video: (
    <>
      <rect x="2" y="5" width="14" height="14" rx="2" />
      <path d="m16 10 6-4v12l-6-4" />
    </>
  ),
  photo: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="2" />
      <path d="m21 16-5-5-9 9" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v4" />
    </>
  ),
  cal: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  play: (
    <>
      <path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />
    </>
  ),
  star: (
    <>
      <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
    </>
  ),
}

type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'>

function Svg({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  )
}

export function SegmentIcon({ name, ...props }: IconProps & { name: SegmentIconKey }) {
  return <Svg {...props}>{SEGMENT_PATHS[name] ?? SEGMENT_PATHS.general}</Svg>
}

export function UiIcon({ name, ...props }: IconProps & { name: UiIconKey }) {
  return <Svg {...props}>{UI_PATHS[name]}</Svg>
}

/** Construction Owners hard-hat mark (reference `CO_MARK`). */
export function CoMark(props: IconProps) {
  return (
    <Svg width={20} height={20} strokeWidth={2} {...props}>
      <path d="M4 18h16M6 18v-4a6 6 0 0 1 12 0v4" />
      <path d="M10 8V5h4v3" />
    </Svg>
  )
}
