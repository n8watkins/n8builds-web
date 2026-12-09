import HeroGrid from '@/components/sections/HeroGrid'
import styles from './CardBackdrop.module.css'

/**
 * The networking card's backdrop: the homepage hero's grid, whose lit blocks
 * fade in, wander and fade out, over two soft lights that drift (owner,
 * 2026-12-08: "bring the blocks from the portfolio"). Decorative; still under
 * reduced motion.
 */
export default function CardBackdrop() {
  return (
    <div aria-hidden="true" data-card-backdrop="" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className={`${styles.glow} ${styles.glowA}`} />
      <div className={`${styles.glow} ${styles.glowB}`} />
      <HeroGrid tones={CARD_TONES} />
    </div>
  )
}

// Brighter than the hero's own blues: on the card the blocks are the show, and its panels sit over them.
const CARD_TONES = ['#12306b', '#0e4a7a', '#1a3a8a', '#0b5c86']

/** The portrait's surround: a pulse of light and a ring that turns slowly. */
export function PortraitRing() {
  return (
    <>
      <div aria-hidden="true" className={styles.halo} />
      <div aria-hidden="true" className={styles.ring} />
    </>
  )
}
