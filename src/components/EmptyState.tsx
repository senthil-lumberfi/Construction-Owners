import type { ReactNode } from 'react'

/** Dashed empty-state box (reference `.empty`). */
export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}
