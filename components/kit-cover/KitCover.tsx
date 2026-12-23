import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { FiActivity, FiExternalLink, FiGrid } from 'react-icons/fi'
import CoverArt from './CoverArt'
import CoverField from './CoverField'
import { COVER_ART, KIT_LINE, KIT_NAME, REPO } from './cover'
import styles from './KitCover.module.css'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300'
const quietLink = `inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm whitespace-nowrap text-slate-300 transition-colors duration-200 hover:bg-white/5 hover:text-slate-100 sm:px-3 ${focusRing}`
const button = `inline-flex min-h-12 items-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors duration-200 sm:text-base ${focusRing}`

/** A page of the site, or a place on GitHub, which opens in a new tab. */
function PageLink({ href, children }: { href: string; children: ReactNode }) {
  if (href.startsWith('/'))
    return (
      <Link href={href} className={quietLink}>
        {children}
      </Link>
    )
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={quietLink}>
      {children}
      <FiExternalLink aria-hidden="true" className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

/**
 * The component library's front door: one screen with the kit's name, one line and two ways in, over living
 * dots, or a picture once there is one (cover.ts). Page links sit at the top left, the small print at the bottom right (owner, 2026-12-21).
 */
export default function KitCover() {
  return (
    <div data-kit-cover="" className="relative isolate grid min-h-svh grid-rows-[auto_1fr_auto] overflow-hidden bg-darkBlue">
      {COVER_ART ? <CoverArt art={COVER_ART} /> : <CoverField />}

      <header className="px-3 pt-2 sm:px-5 [@media(min-width:40rem)_and_(min-height:30rem)]:pt-4">
        <nav aria-label="Kit pages" className="flex w-fit">
          <PageLink href={`${REPO}/blob/main/docs/design/DESIGN.md`}>Design rules</PageLink>
          <PageLink href="/preview/wire">Page example</PageLink>
          <PageLink href={REPO}>Code</PageLink>
        </nav>
      </header>

      <main id="main-content" tabIndex={-1} // Over a picture the words keep to the calm upper half; without one they sit in the middle.
        className={`flex flex-col items-center px-5 text-center focus:outline-none ${
          COVER_ART ? 'pt-[min(9svh,6rem)] [@media(max-height:30rem)]:pt-3' : 'justify-center'
        }`}>
        <h1 className={`${styles.name} flex items-center gap-[0.24em] leading-none font-extrabold tracking-tight whitespace-nowrap text-slate-50`}>
          <Image src="/brand/n8-mark.png" alt="" width={1086} height={826} sizes="128px" loading="eager" className="h-[0.92em] w-auto" />
          {KIT_NAME}
        </h1>
        <p className="mt-[min(3svh,1.5rem)] text-base text-balance text-slate-300 [@media(min-width:40rem)_and_(min-height:30rem)]:text-xl">{KIT_LINE}</p>
        <div className="mt-[min(4.5svh,2rem)] flex gap-3">
          <Link href="/preview/components#lit-button" className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>
            <FiGrid aria-hidden="true" className="h-4 w-4" />
            Components
          </Link>
          <Link
            href="/preview/components#build-loop"
            className={`${button} border border-white/12 bg-white/4 text-slate-200 hover:bg-white/8 hover:text-slate-50`}
          >
            <FiActivity aria-hidden="true" className="h-4 w-4" />
            Motion
          </Link>
        </div>
      </main>

      <footer className="px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:px-5 [@media(min-width:40rem)_and_(min-height:30rem)]:pb-4">
        <nav aria-label="Privacy, terms and maker" className="ml-auto flex w-fit">
          <PageLink href="/privacy">Privacy</PageLink>
          <PageLink href="/preview/kit/terms">Terms</PageLink>
          <PageLink href="/">By n8builds</PageLink>
        </nav>
      </footer>
    </div>
  )
}
