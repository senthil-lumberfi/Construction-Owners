'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface ToastOptions {
  /** A button in the toast, e.g. Undo. Clicking it closes the toast. */
  action?: { label: string; onClick: () => void }
  /** How long it stays, in ms (default 2.8s, like the live site). */
  duration?: number
}

type ToastFn = (message: string, options?: ToastOptions) => void

const ToastContext = createContext<ToastFn>(() => {})
const ToastRefContext = createContext<React.RefObject<HTMLButtonElement | null> | null>(null)

export function useToast(): ToastFn {
  return useContext(ToastContext)
}

/** The toast's action button (to move focus there when its trigger has gone). */
export function useToastActionRef() {
  return useContext(ToastRefContext)
}

/**
 * Bottom-center status toast (live site `.toast`, 2.8s). With an action it stays
 * for `duration`, and longer while hovered or while its button has focus.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('')
  const [action, setAction] = useState<ToastOptions['action']>()
  const [on, setOn] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const box = useRef<HTMLDivElement | null>(null)
  const actionRef = useRef<HTMLButtonElement | null>(null)

  const stop = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  const start = useCallback((ms: number) => {
    stop()
    timer.current = setTimeout(function hide() {
      // Stay while the pointer is over it or its button has focus (keyboard Undo).
      const el = box.current
      if (
        el?.querySelector('button') &&
        (el.matches(':hover') || el.contains(document.activeElement))
      ) {
        timer.current = setTimeout(hide, 1000)
        return
      }
      timer.current = null
      setOn(false)
    }, ms)
  }, [])

  const toast = useCallback<ToastFn>(
    (m, options) => {
      setMessage(m)
      setAction(options?.action)
      setOn(true)
      start(options?.duration ?? 2800)
    },
    [start],
  )

  useEffect(() => stop, [])

  return (
    <ToastContext.Provider value={toast}>
      <ToastRefContext.Provider value={actionRef}>
        {children}
        <div
          ref={box}
          className={cn('toast', on && 'on', on && action && 'has-action')}
          role="status"
          aria-live="polite"
        >
          {message}
          {action ? (
            <button
              ref={actionRef}
              type="button"
              className="toast-act"
              tabIndex={on ? 0 : -1}
              onClick={() => {
                stop()
                setOn(false)
                action.onClick()
              }}
            >
              {action.label}
            </button>
          ) : null}
        </div>
      </ToastRefContext.Provider>
    </ToastContext.Provider>
  )
}
