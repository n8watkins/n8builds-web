'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import DotIcon from '@/components/dots/DotIcon'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import styles from './BuildLoop.module.css'

export const LOOP_STEPS = ['prompt', 'build', 'ship', 'repeat'] as const

/**
 * The build loop: prompt, build, ship, repeat, on one wire. A light goes round
 * it, and tapping a step jumps there. `onStep` hears each step the light
 * reaches, with the step's element. It rests off screen, and under reduced
 * motion it moves only when tapped.
 */
export default function BuildLoop({ stepMs = 4600, onStep }: { stepMs?: number; onStep?: (step: number, chip: Element | null) => void }) {
  const reduced = usePrefersReducedMotion()
  const [step, setStep] = useState(0)
  const [resting, setResting] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const chips = useRef<(HTMLButtonElement | null)[]>([])
  const heard = useRef(onStep)
  useEffect(() => {
    heard.current = onStep
  }, [onStep])

  const go = useCallback((next: number) => {
    setStep(next)
    heard.current?.(next, chips.current[next])
  }, [])

  useEffect(() => {
    if (!root.current) return
    const sight = new IntersectionObserver((entries) => setResting(!entries[entries.length - 1].isIntersecting))
    sight.observe(root.current)
    return () => sight.disconnect()
  }, [])

  const still = reduced || resting
  useEffect(() => {
    if (still) return
    const t = setTimeout(() => go((step + 1) % LOOP_STEPS.length), stepMs)
    return () => clearTimeout(t)
  }, [step, still, stepMs, go])

  return (
    <div ref={root} role="group" aria-label="The build loop" className={styles.frame}>
      <div className={styles.loop} data-still={still ? '' : undefined} style={{ ['--step' as string]: `${stepMs}ms` }}>
        {LOOP_STEPS.map((name, i) => (
          <div key={name} className={styles.stop}>
            <button
              ref={(el) => {
                chips.current[i] = el
              }}
              type="button"
              onClick={() => go(i)}
              aria-current={i === step ? 'step' : undefined}
              data-lit={i === step ? '' : undefined}
              className={styles.chip}
            >
              <DotIcon name={name} className={styles.chipIcon} />
              <span>{name}</span>
            </button>
            {i < LOOP_STEPS.length - 1 && <span aria-hidden="true" className={styles.link} data-on={i === step ? '' : undefined} />}
          </div>
        ))}
        <span aria-hidden="true" className={styles.back} data-on={step === LOOP_STEPS.length - 1 ? '' : undefined} />
      </div>
    </div>
  )
}
