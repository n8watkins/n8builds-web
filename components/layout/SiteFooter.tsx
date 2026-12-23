import Image from 'next/image'
import Link from '@/components/ui/IntentLink'
import Reveal from '@/components/ui/Reveal'
import CookieSettingsButton from '@/components/consent/CookieSettingsButton'
import { SOCIALS, isExternal, type Social } from '@/data/socials'
import { isOutbound, refHref } from '@/lib/referrals'
import { STREAMING_SHOWN } from '@/lib/streaming'
import { TECH_FOR_PROS } from '@/lib/techForPros'

/**
 * The footer on every page: a sitemap (every page and section, so the build
 * log and the rest are always one click away), then the copyright and socials.
 * Its "Send me a message" link opens the contact panel in place (ContactPanelLoader);
 * the homepage's "Send me a message" band sits just above it.
 */

const SITEMAP: { heading: string; links: { label: string; href: string; strong?: boolean }[]; cookieSettings?: boolean }[] = [
  {
    heading: 'The Lab',
    links: [
      { label: 'Featured builds', href: '/#featured' },
      { label: 'Chrome extensions', href: '/#extensions' },
      { label: 'Upcoming', href: '/upcoming' },
      { label: 'Games', href: '/games' },
      { label: "Apps and tools I've built", href: '/#tools-i-built' },
    ],
  },
  {
    heading: 'Read and watch',
    links: [
      // Not a Lab part since 2026-11-08: it sits above the Lab, under "What I'm working on".
      // "Full build log": it opens /builds, unlike the navbar's Build log, which scrolls to the homepage's (2026-11-08).
      { label: 'Full build log', href: '/builds' },
      { label: 'Notions', href: '/blog' },
      ...(STREAMING_SHOWN ? [{ label: 'Live', href: '/live' }] : []),
      { label: 'People I follow', href: '/#people' },
      { label: 'Loadout', href: '/#loadout' },
      // The two builds with no card anywhere: /builds dropped its list of every build on 2026-12-22.
      { label: 'How I built this site', href: '/builds/n8builds' },
      { label: 'How I built my portfolio', href: '/builds/portfolio' },
    ],
  },
  {
    // The email address first and brighter than the rest, under a heading that says what it is (owner, 2026-12-21).
    heading: 'Contact',
    links: [
      { label: 'contact@n8builds.dev', href: 'mailto:contact@n8builds.dev', strong: true },
      { label: 'Send me a message', href: '/#contact' },
    ],
  },
  {
    heading: 'More',
    links: [
      // Both counted, like the navbar's (lib/referrals.ts). Words only, no icon in the text (owner, 2026-12-21).
      { label: 'Developer portfolio', href: refHref('portfolio', 'footer') },
      { label: TECH_FOR_PROS.domain, href: refHref('techforpros', 'footer') },
      { label: 'Source on GitHub', href: 'https://github.com/n8watkins/n8builds-web' },
      { label: 'Privacy', href: '/privacy' },
    ],
    // Reopens the analytics consent banner (components/consent).
    cookieSettings: true,
  },
]
const ICON_SIZE: Record<Social['size'], string> = { sm: 'h-4.5 w-4.5', md: 'h-5 w-5', lg: 'h-6 w-6' }

const SiteFooter = () => (
  // data-site-footer: the networking card's pages hide it (app/card/layout.tsx).
  <footer data-site-footer="" className="relative z-10 border-t border-white/8 bg-darkBlue">
    {/* Fades up as it scrolls into view, like the sections above it. */}
    {/* Bottom padding clears the floating buttons (back to top, and the homepage's Sections button):
        24px from the edge plus 44px tall, plus room to breathe, plus the phone's safe area. */}
    {/* `tight:` classes: the tight phone home page's (/preview/tight, app/globals.css); elsewhere they do nothing. */}
    <Reveal className="mx-auto max-w-site px-5 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-12 sm:px-8 tight:pt-6 tight:pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <nav aria-label="Sitemap" className="grid grid-cols-2 gap-8 sm:grid-cols-4 tight:gap-x-4 tight:gap-y-5">
        {SITEMAP.map((group) => (
          <div key={group.heading}>
            <p className="mb-3 text-[0.7rem] font-bold uppercase tracking-label text-slate-450 tight:mb-1.5">{group.heading}</p>
            <ul className="flex flex-col gap-0 sm:gap-2">
              {group.links.map((link) => (
                <li key={link.href}>
                  {isOutbound(link.href) ? (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-11 w-fit items-center gap-1.5 text-sm sm:min-h-6 text-slate-300 transition-colors hover:text-cyan-200"
                    >
                      {/* One text run, so a wrapped label keeps its arrow on the last line. With large text on a
                          small phone a long label breaks instead of pushing the page sideways. */}
                      <span className="wrap-anywhere">
                        {link.label}
                        <span aria-hidden="true" className="ml-1.5 text-slate-500">↗</span>
                        <span className="sr-only"> (opens in a new tab)</span>
                      </span>
                    </a>
                  ) : link.href.startsWith('mailto:') ? (
                    <a
                      href={link.href}
                      className={`flex min-h-11 w-fit items-center text-sm transition-colors hover:text-cyan-200 sm:inline sm:min-h-0 ${
                        link.strong ? 'font-semibold text-cyan-300 max-[359px]:text-xs' : 'text-slate-300'
                      }`}
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link href={link.href} className="flex min-h-11 w-fit items-center text-sm sm:inline sm:min-h-0 text-slate-300 transition-colors hover:text-cyan-200">
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
              {group.cookieSettings && (
                <li>
                  <CookieSettingsButton className="flex min-h-11 w-fit cursor-pointer items-center text-left text-sm sm:inline-block sm:min-h-0 text-slate-300 transition-colors hover:text-cyan-200" />
                </li>
              )}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-10 flex flex-col-reverse items-center justify-between gap-6 border-t border-white/8 pt-6 lg:flex-row tight:mt-5 tight:flex-row tight:flex-wrap tight:justify-center tight:gap-x-3 tight:gap-y-0 tight:pt-3">
        <div className="flex items-center gap-2.5">
          <Image src="/brand/n8-mark.png" alt="" width={1086} height={826} sizes="27px" className="h-5 w-auto" />
          <span className="text-sm font-bold text-slate-200">n8builds</span>
        </div>
        <p className="text-xs text-slate-450 lg:text-sm">© 2026 n8builds.dev. All rights reserved.</p>
        <nav aria-label="Footer social media links" className="flex items-center gap-1">
          {SOCIALS.map(({ label, href, Icon, size, color }) => (
            <a
              key={label}
              href={href}
              {...(isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              aria-label={isExternal(href) ? `${label} (opens in a new tab)` : label}
              title={label}
              className="flex h-11 w-11 items-center justify-center rounded-full text-slate-400 transition-colors duration-200 hover:bg-white/10 hover:text-slate-200"
            >
              <Icon aria-hidden className={`${ICON_SIZE[size]} ${color ?? ''}`} />
            </a>
          ))}
        </nav>
      </div>
    </Reveal>
  </footer>
)

export default SiteFooter
