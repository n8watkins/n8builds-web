import { useId } from 'react'
import CardLights from './CardLights'
import { CELL, COLS, ROWS } from './cardGrid'
import styles from './CardBackdrop.module.css'

/**
 * The networking card's backdrop: a faint grid, lights that run along its
 * lines (CardLights), and two soft glows that drift under it (owner,
 * 2026-12-08: "the lines that make up the squares ... light up ... kind of
 * like Tron"). Decorative; under reduced motion the lights are off.
 */
export default function CardBackdrop() {
  const id = useId()
  return (
    <div aria-hidden="true" data-card-backdrop="" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className={`${styles.glow} ${styles.glowA}`} />
      <div className={`${styles.glow} ${styles.glowB}`} />
      <div className={`${styles.fade} absolute inset-0`}>
        <svg className="absolute left-1/2 top-0 -translate-x-1/2" width={COLS * CELL} height={ROWS * CELL} xmlns="http://www.w3.org/2000/svg" fill="none">
          <defs>
            <pattern id={id} width={CELL} height={CELL} patternUnits="userSpaceOnUse">
              <path d={`M.5 ${CELL}V.5H${CELL}`} stroke="rgba(148,163,184,0.09)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${id})`} />
        </svg>
        <CardLights />
      </div>
    </div>
  )
}

/** The portrait's surround: a pulse of light and a ring that turns slowly. */
export function PortraitRing() {
  return (
    <>
      <div aria-hidden="true" className={styles.halo} />
      <div aria-hidden="true" className={styles.ring} />
    </>
  )
}
