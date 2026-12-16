'use client'
import { useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import LiveDots from '@/components/wire/LiveDots'

const never = () => () => {}

/** The live dots along the foot of the site footer, which the root layout owns: so they are drawn into it. */
export default function FooterCurrents() {
  const footer = useSyncExternalStore(
    never,
    () => document.querySelector('[data-site-footer]'),
    () => null,
  )
  return footer
    ? createPortal(
        // On a phone the page's floating buttons sit in the bottom corners: room for them under the credit.
        <div data-footer-currents="" className="max-sm:pb-20">
          <LiveDots />
        </div>,
        footer,
      )
    : null
}
