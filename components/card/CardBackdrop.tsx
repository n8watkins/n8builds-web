import styles from './CardBackdrop.module.css'

/**
 * The networking card's backdrop: three soft lights that drift, the hero's
 * faint grid sliding under them, and a band of light that crosses now and
 * then (owner, 2026-12-08: "some animations happening in the background").
 * Decorative and CSS only; still under reduced motion.
 */
export default function CardBackdrop() {
  return (
    <div aria-hidden="true" data-card-backdrop="" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className={`${styles.glow} ${styles.glowA}`} />
      <div className={`${styles.glow} ${styles.glowB}`} />
      <div className={`${styles.glow} ${styles.glowC}`} />
      <div className={styles.grid} />
      <div className={styles.sweep} />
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
