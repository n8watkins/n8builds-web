import Link from 'next/link'
import type { ReactNode } from 'react'
import { FiArrowUpRight } from 'react-icons/fi'
import styles from './LitButton.module.css'

/** A link that lifts off a lit cyan-to-blue edge, with its arrow going ahead. */
export default function LitButton({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} data-lit-button="" className={`${styles.lit} ${className}`}>
      <span className={styles.face}>
        {children}
        <FiArrowUpRight aria-hidden="true" />
      </span>
    </Link>
  )
}
