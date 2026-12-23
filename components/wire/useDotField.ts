'use client'
import { useEffect, useRef, type RefObject } from 'react'
import { latestEntry } from '@/lib/intersection'
import type { Field, FieldForm } from '@/lib/manaburn/field.mjs'

export type FieldLook = Parameters<Field['tune']>[0]

/** The site's navy and its cyan and blue: every field prints in the same inks. */
const INKS = {
  canvas: ['#050812', '#050812'],
  ink: ['#2563c9', '#2563c9'],
  accent: ['#67e8f9', '#67e8f9'],
} satisfies Parameters<Field['setColors']>[0]

/** Whether WebGL here is drawn by the processor, for want of a graphics card: too slow for a moving field the size of a screen. */
function drawnInSoftware() {
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
  if (!gl) return true
  // Some browsers hand out a software one all the same: its name tells.
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return /swiftshader|llvmpipe|softpipe|basic render/i.test(name)
}

/**
 * Runs Manaburn's dot field on a canvas filling `box`. It loads when the box
 * comes near, rests while it is off screen, and stands still under reduced
 * motion. The caller moves it through the returned ref: `pointer` wakes the
 * dots around a place in the box, `poke` sends a ring out from it.
 */
export function useDotField(
  box: RefObject<HTMLElement | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
  { form, cell = 5, speed = 0.6, look, needsCard = false }: {
    form: FieldForm
    cell?: number
    speed?: number
    /** Any other dial of the field. Keep it a constant: a new object starts the field again. */
    look?: FieldLook
    /** For a big field: without a graphics card it is one still picture. */
    needsCard?: boolean
  },
) {
  const field = useRef<Field | null>(null)

  useEffect(() => {
    const host = box.current
    const sheet = canvas.current
    if (!host || !sheet) return
    let gone = false
    let loading = false
    let seen = false
    let held = false
    const start = async () => {
      loading = true
      const { mountField } = await import('@/lib/manaburn/field.mjs')
      if (gone) return
      const f = mountField(host, sheet, 'dark', () => [])
      f.setForm(form)
      f.setColors(INKS)
      f.tune({ cell, dot: 0.72, speed, ...look })
      held = needsCard && drawnInSoftware()
      f.pause(held || !seen)
      field.current = f
    }
    const sight = new IntersectionObserver(
      (entries) => {
        seen = latestEntry(entries).isIntersecting
        if (seen && !loading) void start()
        field.current?.pause(held || !seen)
      },
      { rootMargin: '80px' },
    )
    sight.observe(host)
    return () => {
      gone = true
      sight.disconnect()
      field.current?.destroy()
      field.current = null
    }
  }, [box, canvas, form, cell, speed, look, needsCard])

  return field
}
