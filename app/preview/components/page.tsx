import type { Metadata } from 'next'
import Navbar from '@/components/layout/Navbar'
import '@/components/wire/wire.css'
import '@/components/build-log/build-log-card.css'
import { examples } from './catalog'
import ComponentWorkbench from './ComponentWorkbench'

// The site's own components, each one running (owner, 2026-12-16: "I want to be able to see the
// component card page"). Every card imports the component the site uses, never a copy of it.
// Unlisted until the owner has seen it: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Components | n8builds',
  robots: { index: false, follow: false },
}

export const revalidate = 21600

export default function ComponentsPreview() {
  return (
    <div data-wires="">
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative min-h-screen w-full bg-linear-to-b from-darkBlue via-[#06101f] to-darkBlue text-slate-300 focus:outline-none"
      >
        <div className="relative z-10 mx-auto max-w-site px-4 pt-24 pb-12 sm:px-8 md:pt-28">
          <p className="text-xs font-bold tracking-[0.18em] text-cyan-300 uppercase">N8’s Lab</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-50 sm:text-4xl">N8 Builds Component Kit</h1>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-[#9cadc5] sm:text-base">
            Browse the site’s building blocks, or switch to Motion to try what moves. The code is open source and MIT-licensed.
          </p>
          <ComponentWorkbench examples={examples} defaultId="tag-pill" />
        </div>
      </main>
    </div>
  )
}
