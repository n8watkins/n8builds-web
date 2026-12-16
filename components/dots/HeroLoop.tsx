'use client'
import { useEffect, useRef } from 'react'
import BuildLoop from '@/components/dots/BuildLoop'
import { useDotField } from '@/components/dots/useDotField'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import type { FieldForm } from '@/lib/manaburn/field.mjs'
import styles from './HeroDots.module.css'

/** What the dots do at each step: an idea sparks, work flows, a release opens, and it swirls back round. */
const FORMS = ['cinders', 'currents', 'bloom', 'caustics'] as const satisfies readonly FieldForm[]

/** Shipping sets off flowers either side of the words: when (ms into the step) and where (fractions of the hero). */
const BLOOMS = [
  [500, 0.1, 0.3],
  [1050, 0.9, 0.26],
  [1700, 0.14, 0.74],
  [2300, 0.87, 0.68],
  [3000, 0.07, 0.42],
] as const

/** The hero's build loop and the field of dots behind the whole hero: each step's pattern sweeps out from its chip. */
export default function HeroLoop() {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduced = usePrefersReducedMotion()
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const { show, poke } = useDotField(box, canvas, { form: FORMS[0], area: () => document.getElementById('home') })

  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  useEffect(() => clear, [])

  return (
    <>
      <div ref={box} aria-hidden="true" data-hero-field="" className={styles.field}>
        <canvas ref={canvas} className={styles.canvas} />
      </div>
      <div className={styles.loopSlot}>
        <BuildLoop
          onStep={(step, chip) => {
            clear()
            show(FORMS[step], chip)
            if (FORMS[step] === 'bloom' && !reduced) timers.current = BLOOMS.map(([at, x, y]) => setTimeout(() => poke(x, y), at))
          }}
        />
      </div>
    </>
  )
}
