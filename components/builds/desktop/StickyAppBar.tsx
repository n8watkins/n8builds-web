'use client'
import { useEffect, useState } from 'react'
import Image from 'next/image'
import { FiDownload } from 'react-icons/fi'

/** The site's own bar (components/layout/Navbar.tsx) is this tall; this bar sits right under it. */
const NAV = 68

/**
 * Below 1024px, a desktop app's preview page keeps the app in view once its
 * Download (AppIdentityPhone, `#app-download-phone`) has scrolled up under
 * the site's bar (owner, 2026-12-16: "as I scroll down I should see Traybay
 * with the icon in a sticky bar of what this is"): a slim bar under the
 * site's own with the icon, the name and a Download. It slides in and out;
 * while hidden it is inert and out of the accessibility tree. From 1024px the
 * sidebar holds the same, so it never shows there.
 */
export default function StickyAppBar({
  name,
  icon,
  href,
  buttonClassName = 'inline-flex items-center gap-1.5 rounded-lg bg-linear-to-r from-blue-600 to-cyan-700 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:from-blue-700 hover:to-cyan-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300',
}: {
  name: string
  icon?: string
  href: string
  /** The Download's look, for a page with buttons of its own (Scribe's preview). */
  buttonClassName?: string
}) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const target = document.getElementById('app-download-phone')
    if (!target) return
    const observer = new IntersectionObserver(
      ([entry]) => setShown(!entry.isIntersecting && entry.boundingClientRect.top < NAV),
      { rootMargin: `-${NAV}px 0px 0px 0px` },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [])
  return (
    <div
      className={`fixed inset-x-0 top-[68px] z-30 border-b border-white/[0.07] bg-darkBlue/95 backdrop-blur-2xl transition-[translate,opacity] duration-200 motion-reduce:transition-none lg:hidden ${
        shown ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-2 opacity-0'
      }`}
      inert={!shown}
      aria-hidden={!shown || undefined}
      data-sticky-app-bar={shown ? 'shown' : 'hidden'}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-5 sm:px-8">
        {icon ? (
          <Image src={icon} alt="" width={32} height={32} unoptimized={icon.endsWith('.svg')} className="h-8 w-8 shrink-0 rounded-lg ring-1 ring-white/10" />
        ) : null}
        <p className="min-w-0 flex-1 truncate text-base font-bold text-slate-100">{name}</p>
        <a
          href={href}
          className={`shrink-0 ${buttonClassName}`}
        >
          <FiDownload aria-hidden className="h-4 w-4" />
          Download<span className="sr-only"> {name}</span>
        </a>
      </div>
    </div>
  )
}
