'use client'
import Link from 'next/link'
import { FaWindows } from 'react-icons/fa6'
import { FiDownload, FiFileText } from 'react-icons/fi'
import { usePlatform } from '@/hooks/usePlatform'
import type { PlatformDownload } from '@/lib/downloads'

/** A button in the row: the same box for the solid and the outline look, so swapping them shifts nothing. */
const button =
  'inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 min-[360px]:px-4'
// Scribe's own blue (the Lab's Scribe row), white on it at 5:1 and up.
const solid = `${button} border border-transparent bg-linear-to-r from-blue-600 to-sky-700 text-white hover:from-blue-700 hover:to-sky-800`
const outline = `${button} border border-white/12 bg-white/4 text-slate-200 hover:border-white/20 hover:bg-white/8 hover:text-white`

/**
 * Scribe's two main buttons and the line under them (owner, 2026-11-08).
 * Scribe is Windows only (owner, 2026-12-13). On Windows the download leads,
 * with what it fetches under it; anywhere else (a Mac, Linux, a phone, a
 * tablet) "Full story" leads, the Windows download beside it, and the line
 * says plainly it is a Windows app. The server renders the Windows version
 * and the browser checks its platform once hydrated; every version is the
 * same size, and the line under them keeps room for two lines, so nothing
 * moves.
 */
export default function ScribeActions({
  download,
  story,
}: {
  /** Scribe's Windows download (lib/downloads.ts, scribeDownload). */
  download: PlatformDownload
  /** Scribe's build page. */
  story: string
}) {
  const platform = usePlatform()
  const onWindows = platform === 'windows'
  const downloadLink = (
    <a key="download" href={download.href} aria-describedby="scribe-download-note" className={onWindows ? solid : outline}>
      <FiDownload className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        Download for <FaWindows className="mr-1 inline-block h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
        Windows
      </span>
    </a>
  )
  const storyLink = (
    <Link key="story" href={story} className={onWindows ? outline : solid}>
      <FiFileText className="h-4 w-4 shrink-0" aria-hidden="true" />
      Full story
      <span className="sr-only"> of Scribe</span>
    </Link>
  )
  return (
    <div data-scribe-platform={platform} className="@container">
      {/* Side by side where the column has room (a container query), stacked where it hasn't. */}
      {/* On the tight phone page (`tight:`, app/globals.css) always side by side, the first as wide as its words. */}
      <div className="grid gap-2 @md:grid-cols-2 tight:grid-cols-[auto_minmax(0,1fr)] tight:gap-1.5 tight:*:px-3 tight:*:text-[13px]">
        {onWindows ? [downloadLink, storyLink] : [storyLink, downloadLink]}
      </div>
      {/* Left out on the tight phone page: Scribe's line above already says Windows (owner, 2026-12-17: less description). */}
      <p id="scribe-download-note" className="mt-1.5 min-h-8 text-xs leading-4 text-pretty text-slate-400 tight:hidden">
        {onWindows ? download.facts : 'Scribe is a desktop app for Windows.'}
      </p>
    </div>
  )
}
