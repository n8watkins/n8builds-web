import type { ReactNode } from 'react'
import { isOutbound } from '@/lib/referrals'

/**
 * A link that may lead into the contact form with a preset (lib/contactPresets.ts),
 * `/?inquiry=<id>#contact`: a real link, so it works before hydration and from
 * any page. The contact panel's loader (components/ContactForm/ContactPanelLoader.tsx)
 * opens the panel in place for it, with the message started. Any other href is
 * an ordinary link (a new tab when it leaves the site, and it says so to screen readers).
 */
export default function ContactPresetLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  // A counted short link (/techforpros?from=...) leaves the site too.
  const internal = href.startsWith('/') && !isOutbound(href)
  return (
    <a href={href} className={className} {...(internal ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>
      {children}
      {!internal && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  )
}
