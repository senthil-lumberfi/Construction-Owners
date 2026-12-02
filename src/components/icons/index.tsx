/**
 * Icons, 24×24 stroke icons drawn in currentColor. No icon library (spec §3).
 * Segment icons, pin, org and bell follow the live site (design/reference-live.html
 * `ICON`). news / video / photo / mic / cal / play / star come from
 * design/reference-ui.html (`UI`) for the media partner hub.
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
  general: <path d="M6 21V3M3 21h7M6 4h14M6 4l4 4M10 4v4M20 4v5M18 9h4v3h-4z" />,
  electrical: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  mechanical: (
    <>
      <circle cx="12" cy="12" r="2" />
      <path d="M12 10c0-4 1-7 4-7 2 0 2 3-1 5M14 12c4 0 7 1 7 4 0 2-3 2-5-1M12 14c0 4-1 7-4 7-2 0-2-3 1-5M10 12c-4 0-7-1-7-4 0-2 3-2 5 1" />
    </>
  ),
  concrete: (
    <path d="M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19" />
  ),
  roofing: <path d="M2 12 12 4l10 8M5 10v10h14V10M10 20v-5h4v5" />,
  civil: <path d="M9.5 3h5l5 16h-15zM7.6 9h8.8M5.9 14.5h12.2M2 21h20" />,
  interiors: <path d="M4 4h13v5H4zM17 6.5h3v5h-8v3M11 14.5h2V21h-2z" />,
  fire: (
    <path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-4 5-4 7-1-.8-2-2-2-3-2 2-3 5-3 8 0 4 3 7 7 7z" />
  ),
  finance: <path d="M3 21h18M5 21V11M10 21V5M15 21v-7M20 21V9" />,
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
      <path d="M12 21s-7-6.3-7-12a7 7 0 0 1 14 0c0 5.7-7 12-7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </>
  ),
  org: <path d="M4 21V6l8-3 8 3v15M9 21v-4h6v4M8 9h2M14 9h2M8 13h2M14 13h2M2 21h20" />,
  bell: <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />,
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
  play: <path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />,
  star: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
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

/** Construction Owners hard-hat logo (live site `.logo`), white fill. */
export function LogoMark(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true" focusable="false" {...props}>
      <path d="M5 12.2a7 7 0 0 1 4.6-6.5V9h1.6V4.6a7 7 0 0 1 1.6 0V9h1.6V5.7A7 7 0 0 1 19 12.2v.6h1v1.8H4v-1.8h1z" />
      <path d="M5.2 16h13.6c.6 0 1 .5 1 1v1.4c0 1-.8 1.8-1.8 1.8h-2.6c-.8 0-1.5-.5-1.8-1.2l-.4-1h-2.4l-.4 1c-.3.7-1 1.2-1.8 1.2H6c-1 0-1.8-.8-1.8-1.8V17c0-.5.4-1 1-1zm1 1.4v1c0 .2.2.4.4.4h2c.2 0 .4-.1.4-.3l.3-1.1zm8.7 0 .3 1.1c.1.2.2.3.4.3h2c.2 0 .4-.2.4-.4v-1z" />
    </svg>
  )
}
