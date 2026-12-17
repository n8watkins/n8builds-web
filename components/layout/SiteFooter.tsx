import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import Reveal from '@/components/ui/Reveal'
import CookieSettingsButton from '@/components/consent/CookieSettingsButton'
import { SOCIALS, isExternal, type Social } from '@/data/socials'
import { isOutbound, refHref } from '@/lib/referrals'
import { TECH_FOR_PROS } from '@/lib/techForPros'
import TechForProsMark from '@/components/ui/TechForProsMark'
import { LuArrowUpRight, LuLayoutTemplate } from 'react-icons/lu'

/**
 * The footer on every page: a sitemap (every page and section, so the build
 * log and the rest are always one click away), then the copyright and socials.
 * Its "Contact form" link opens the contact panel in place (ContactPanelLoader);
 * the homepage's "Shoot me a message" band sits just above it.
 */

const SITEMAP: { heading: string; links: { label: string; href: string; mark?: ReactNode }[]; cookieSettings?: boolean }[] = [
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
      { label: 'Live', href: '/live' },
      { label: 'People I follow', href: '/#people' },
      { label: 'Loadout', href: '/#loadout' },
    ],
  },
  {
    heading: 'Work with me',
    links: [
      // Counted, like the navbar's (lib/referrals.ts).
      { label: 'Developer portfolio', href: refHref('portfolio', 'footer') },
      // Counted, like the navbar's (lib/referrals.ts).
      { label: TECH_FOR_PROS.domain, href: refHref('techforpros', 'footer'), mark: <TechForProsMark className="h-[18px] w-[18px]" sizes="18px" /> },
      { label: 'Contact form', href: '/#contact' },
      { label: 'contact@n8builds.dev', href: 'mailto:contact@n8builds.dev' },
    ],
  },
  {
    heading: 'Site',
    links: [
      { label: 'Source on GitHub', href: 'https://github.com/n8watkins/n8builds-web' },
      { label: 'Privacy', href: '/privacy' },
    ],
    // Reopens the analytics consent banner (components/consent).
    cookieSettings: true,
  },
]
/**
 * The template offer (owner, 2026-12-12: move "Don't have a site? Use mine as a
 * template" to the footer; it left the Lab): both of my sites are public, MIT-licensed
 * repos. The personal site's build page tells how it is made.
 */
const TEMPLATES = [
  { label: 'Personal site', href: 'https://github.com/n8watkins/n8builds-web', repo: 'n8builds-web' },
  { label: 'Developer portfolio', href: 'https://github.com/n8watkins/dev-portfolio', repo: 'dev-portfolio' },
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
 
      <section
        aria-label="Use my sites as templates"
        data-template-offer=""
        className="mb-10 flex flex-col gap-3 rounded-2xl border border-white/8 bg-white/[0.025] px-4 py-3.5 sm:flex-row sm:items-center sm:gap-5 sm:px-5 tight:mb-5 tight:gap-2 tight:px-3 tight:py-3"
      >
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-300/30">
            <LuLayoutTemplate className="size-[1.125rem]" aria-hidden="true" />
          </span>
          <p className="text-sm text-slate-300">
            <span className="font-semibold text-slate-100">Don&apos;t have a site?</span> Use mine as a template.
          </p>
        </div>
        <ul className="flex flex-wrap items-center gap-2 sm:ml-auto">
          {TEMPLATES.map((t) => (
            <li key={t.repo}>
              <a
                href={t.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/4 px-3 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-300/30 hover:text-cyan-200"
              >
                {t.label}
                <LuArrowUpRight className="size-3.5 text-slate-400" aria-hidden="true" />
                <span className="sr-only"> on GitHub (opens in a new tab)</span>
              </a>
            </li>
          ))}
          <li>
            <Link
              href="/builds/n8builds"
              className="inline-flex min-h-9 items-center rounded-lg text-sm text-slate-400 underline sm:px-2 decoration-white/20 underline-offset-4 transition-colors hover:text-cyan-200 hover:decoration-cyan-200/50"
            >
              How the site is built
            </Link>
          </li>
        </ul>
      </section>

      <nav aria-label="Sitemap" className="grid grid-cols-2 gap-8 sm:grid-cols-4 tight:gap-x-4 tight:gap-y-5">
        {SITEMAP.map((group) => (
          <div key={group.heading}>
            <p className="mb-3 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-slate-450 tight:mb-1.5">{group.heading}</p>
            <ul className="flex flex-col gap-2 tight:gap-1">
              {group.links.map((link) => (
                <li key={link.href}>
                  {isOutbound(link.href) ? (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-6 w-fit items-center gap-1.5 text-sm text-slate-300 transition-colors hover:text-cyan-200"
                    >
                      {/* A 24px flex row, the height of the other links' lines, so an icon doesn't nudge the text off them. */}
                      {link.mark}
                      {/* One text run, so a wrapped label keeps its arrow on the last line. */}
                      <span>
                        {link.label}
                        <span aria-hidden="true" className="ml-1.5 text-slate-500">↗</span>
                        <span className="sr-only"> (opens in a new tab)</span>
                      </span>
                    </a>
                  ) : link.href.startsWith('mailto:') ? (
                    <a href={link.href} className="text-sm text-slate-300 transition-colors hover:text-cyan-200">
                      {link.label}
                    </a>
                  ) : (
                    <Link href={link.href} className="text-sm text-slate-300 transition-colors hover:text-cyan-200">
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
              {group.cookieSettings && (
                <li>
                  <CookieSettingsButton className="cursor-pointer text-left text-sm text-slate-300 transition-colors hover:text-cyan-200" />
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
