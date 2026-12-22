'use client'
import type { ReactNode } from 'react'
import { usePress } from './usePress'
import styles from './Press.module.css'

/** An icon button or a pill that stays on or off, with the same press as the main button. An icon needs a `label`. */
export default function PressButton({
  shape,
  on,
  onToggle,
  label,
  children,
}: {
  shape: 'icon' | 'pill'
  on: boolean
  onToggle: () => void
  label?: string
  children: ReactNode
}) {
  const { handlers } = usePress<HTMLButtonElement>()
  return (
    <button type="button" aria-pressed={on} aria-label={label} onClick={onToggle} {...handlers} data-press="" className={`${styles.press} ${styles.control} ${styles[shape]}`}>
      <span className={`${styles.face} ${styles.shape}`}>{children}</span>
    </button>
  )
}
