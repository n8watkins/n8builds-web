import { useCallback, useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'

/** A quick tap still shows the whole press: it stays down at least this long. */
export const PRESS_MS = 120

/**
 * Marks a control `data-pressed` while a finger, a mouse button, Space or Enter holds it
 * down (Press.module.css draws it). `:active` alone is not enough on a phone: a quick tap
 * can end before it is ever painted, and it stays on when a tap turns into a scroll.
 * Spread `handlers` on the control; `press` plays one press by itself.
 */
export function usePress<T extends HTMLElement>({ off = false }: { off?: boolean } = {}) {
  const el = useRef<T | null>(null)
  const downAt = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const down = useCallback((target: T) => {
    clearTimeout(timer.current)
    el.current = target
    downAt.current = performance.now()
    target.setAttribute('data-pressed', '')
  }, [])
  const up = useCallback((now = false) => {
    clearTimeout(timer.current)
    const target = el.current
    if (!target) return
    const left = now ? 0 : PRESS_MS - (performance.now() - downAt.current)
    if (left <= 0) target.removeAttribute('data-pressed')
    else timer.current = setTimeout(() => target.removeAttribute('data-pressed'), left)
  }, [])
  const press = useCallback(
    (target: T) => {
      down(target)
      up()
    },
    [down, up],
  )
  useEffect(() => () => up(true), [up])

  const key = (e: KeyboardEvent<T>) => e.key === 'Enter' || (e.key === ' ' && e.currentTarget.tagName === 'BUTTON')
  const handlers = {
    onPointerDown: (e: PointerEvent<T>) => {
      if (!off && e.button === 0) down(e.currentTarget)
    },
    onPointerUp: () => up(),
    // The tap became a scroll, or the pointer slid off: nothing will be clicked, so let go at once.
    onPointerCancel: () => up(true),
    onPointerLeave: () => up(),
    onKeyDown: (e: KeyboardEvent<T>) => {
      if (!off && !e.repeat && key(e)) down(e.currentTarget)
    },
    onKeyUp: () => up(),
    onBlur: () => up(true),
  }
  return { handlers, press }
}
