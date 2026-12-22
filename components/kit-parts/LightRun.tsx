import { Fragment } from 'react'
import { LuCheck, LuX } from 'react-icons/lu'
import { STEPS } from './lightSteps'
import styles from './LightRun.module.css'

/** `on`: the light is there. `lit`: it has been and gone. `done` and `failed` are ends, and carry a mark. */
export type ChipLook = 'idle' | 'on' | 'lit' | 'done' | 'failed'
export type WireLook = 'idle' | 'run' | 'lit'

/**
 * The hero's prompt, build and ship chips (components/ui/BuildLoop.tsx) with the light put where
 * the caller says it is, instead of on the hero's fixed clock, so it can wait, stop and carry on.
 * `back` draws the wire under them that leads round again. Decoration: the words beside it say the same.
 */
export default function LightRun({ chips, wires, back, still = false }: { chips: readonly ChipLook[]; wires: readonly WireLook[]; back?: WireLook; still?: boolean }) {
  return (
    <div aria-hidden="true" data-light-run="" data-still={still || undefined} className={styles.run}>
      <div className={styles.row}>
        {STEPS.map((step, i) => {
          const look = chips[i]
          return (
            <Fragment key={step}>
              <span className={styles.chip} data-step={step} data-look={look}>
                <span className={styles.glow} />
                {look === 'on' && (
                  <span className={styles.ring}>
                    <span className={styles.comet} />
                  </span>
                )}
                {step}
                {(look === 'done' || look === 'failed') && <span className={styles.mark}>{look === 'done' ? <LuCheck /> : <LuX />}</span>}
              </span>
              {i < STEPS.length - 1 && (
                <span className={styles.wire} data-look={wires[i]}>
                  <span className={styles.pulse} />
                </span>
              )}
            </Fragment>
          )
        })}
      </div>
      {back && (
        <span className={styles.back} data-look={back}>
          <span className={styles.backTrack}>
            <span className={styles.pulse} />
          </span>
        </span>
      )}
    </div>
  )
}
