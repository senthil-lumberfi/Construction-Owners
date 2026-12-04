/**
 * Renders its children only when `show` is true, so an optional section leaves
 * nothing behind (no wrapper, padding or heading). Pair with `hasContent` from
 * src/lib/hasContent.ts. Shared component: no hooks.
 */
import type { ReactNode } from 'react'

export function Section({ show, children }: { show: unknown; children: ReactNode }) {
  return show ? <>{children}</> : null
}
