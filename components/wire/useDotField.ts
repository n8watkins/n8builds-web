'use client'
import { useEffect, useRef, type RefObject } from 'react'
import { latestEntry } from '@/lib/intersection'
import type { Field, FieldForm } from '@/lib/manaburn/field.mjs'

/** The site's navy and its cyan and blue: every field prints in the same inks. */
const INKS = {
  canvas: ['#050812', '#050812'],
  ink: ['#2563c9', '#2563c9'],
  accent: ['#67e8f9', '#67e8f9'],
} satisfies Parameters<Field['setColors']>[0]

/**
 * Runs Manaburn's dot field on a canvas filling `box`, listening to the pointer
 * over `area` (the box by default). It loads when the box comes near, rests
 * while it is off screen, and stands still under reduced motion.
 */
export function useDotField(
  box: RefObject<HTMLElement | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
  { form, cell = 5, speed = 0.6, area }: { form: FieldForm; cell?: number; speed?: number; area?: () => HTMLElement | null },
) {
  const field = useRef<Field | null>(null)
  const wanted = useRef<FieldForm>(form)
  const options = useRef({ cell, speed, area })

  useEffect(() => {
    const host = box.current
    const sheet = canvas.current
    if (!host || !sheet) return
    const { cell, speed, area } = options.current
    const listen = area?.() ?? host
    let gone = false
    let loading = false
    let seen = false
    const at = (e: PointerEvent | MouseEvent): [number, number] => {
      const b = host.getBoundingClientRect()
      return [e.clientX - b.left, e.clientY - b.top]
    }
    const start = async () => {
      loading = true
      const { mountField } = await import('@/lib/manaburn/field.mjs')
      if (gone) return
      const f = mountField(host, sheet, 'dark', () => [])
      f.setForm(wanted.current)
      f.setColors(INKS)
      f.tune({ cell, dot: 0.72, speed })
      f.pause(!seen)
      field.current = f
    }
    const sight = new IntersectionObserver(
      (entries) => {
        seen = latestEntry(entries).isIntersecting
        if (seen && !loading) void start()
        field.current?.pause(!seen)
      },
      { rootMargin: '80px' },
    )
    sight.observe(host)
    const move = (e: PointerEvent) => field.current?.pointer(...at(e))
    const leave = () => field.current?.leave()
    const poke = (e: MouseEvent) => {
      if (!(e.target as Element).closest('a, button, input, summary')) field.current?.poke(...at(e))
    }
    listen.addEventListener('pointermove', move)
    listen.addEventListener('pointerleave', leave)
    listen.addEventListener('pointercancel', leave)
    listen.addEventListener('click', poke)
    return () => {
      gone = true
      sight.disconnect()
      listen.removeEventListener('pointermove', move)
      listen.removeEventListener('pointerleave', leave)
      listen.removeEventListener('pointercancel', leave)
      listen.removeEventListener('click', poke)
      field.current?.destroy()
      field.current = null
    }
  }, [box, canvas])

  /** Change the form; from an element, the change sweeps out of its middle. */
  const show = (next: FieldForm, from?: Element | null) => {
    wanted.current = next
    const host = box.current
    if (!field.current || !host) return
    if (!from) return field.current.setForm(next)
    const b = host.getBoundingClientRect()
    const f = from.getBoundingClientRect()
    field.current.setForm(next, [f.left + f.width / 2 - b.left, f.top + f.height / 2 - b.top])
  }

  /** Set off the form's own ripple (bloom opens a flower) at a fraction of the box's width and height. */
  const poke = (x: number, y: number) => {
    const b = box.current?.getBoundingClientRect()
    if (b) field.current?.poke(b.width * x, b.height * y)
  }

  return { show, poke }
}
