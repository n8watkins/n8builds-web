import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { LuArrowUpRight } from 'react-icons/lu'
import Navbar from '@/components/layout/Navbar'
import { BuiltToolCard } from '@/components/sections/LoadoutDevTools'
import BubblingFlask from '@/components/ui/BubblingFlask'
import BuildLoop from '@/components/ui/BuildLoop'
import { HammerIcon, PotIcon, PuzzleIcon, ScrollIcon, StarIcon } from '@/components/ui/PartIcons'
import Reveal from '@/components/ui/Reveal'
import SectionMark from '@/components/ui/SectionMark'
import LitButton from '@/components/wire/LitButton'
import LiveDots from '@/components/wire/LiveDots'
import ToolCardLights from '@/components/wire/ToolCardLights'
import { toolsIBuilt } from '@/data/loadout'
import '@/components/wire/wire.css'
import { HeadingDemo, TabsDemo } from './demos'

// The site's own components as cards, each one running (owner, 2026-12-16: "I want to be able to see the
// component card page"). Every card imports the component the site uses, never a copy of it.
// Unlisted until the owner has seen it: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Components | n8builds',
  robots: { index: false, follow: false },
}

export const revalidate = 21600

const CODE = 'https://github.com/n8watkins/n8builds-web/blob/main/'

const Part = ({ name, what, code, wide = false, flush = false, children }: {
  name: string
  what: string
  /** The component's file in the repo. */
  code: string
  wide?: boolean
  /** The component fills its stage edge to edge. */
  flush?: boolean
  children: ReactNode
}) => {
  const id = name.toLowerCase().replaceAll(' ', '-')
  return (
    <li
      id={id}
      data-component=""
      // Two rows shared with the card beside it, so their stages and their words line up.
      className={`row-span-2 grid min-w-0 scroll-mt-24 grid-cols-[minmax(0,1fr)] grid-rows-subgrid gap-0 overflow-hidden rounded-2xl border border-white/8 bg-white/[0.02] ${wide ? 'lg:col-span-2' : ''}`}
    >
      <div className={`relative grid border-b border-white/8 bg-[#050812] ${flush ? '' : 'min-h-56 place-items-center px-4 py-10'}`}>{children}</div>
      <div className="p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-50">{name}</h2>
          <a
            href={`${CODE}${code}`}
            target="_blank"
            rel="noopener noreferrer"
            className="-my-3 inline-flex shrink-0 items-center gap-1 py-3 text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            Code
            <LuArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="sr-only"> for {name} on GitHub (opens in a new tab)</span>
          </a>
        </div>
        <p className="mt-1 max-w-prose text-sm leading-relaxed text-pretty text-[#9cadc5]">{what}</p>
      </div>
    </li>
  )
}

const ICONS = [
  { name: 'Lab', icon: <BubblingFlask className="h-8 w-8" /> },
  { name: 'Build log', icon: <ScrollIcon className="h-8 w-8" /> },
  { name: 'Featured', icon: <StarIcon className="h-8 w-8" /> },
  { name: 'Extensions', icon: <PuzzleIcon className="h-8 w-8" /> },
  { name: "What's cookin'", icon: <PotIcon className="h-8 w-8" /> },
  { name: 'Tools', icon: <HammerIcon className="h-8 w-8" /> },
]
const CARDS = ['pass-env', 'release-kit', 'devguard', 'demo-kit'].flatMap((id) => toolsIBuilt.filter((t) => t.id === id))

export default function ComponentsPreview() {
  return (
    <div data-wires="">
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative min-h-screen w-full bg-linear-to-b from-darkBlue via-[#06101f] to-darkBlue text-slate-300 focus:outline-none"
      >
        <div className="relative z-10 mx-auto max-w-site px-5 pt-28 pb-24 sm:px-8 md:pt-36">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-50 sm:text-5xl">Components</h1>
          <p className="mt-4 max-w-[600px] leading-relaxed text-pretty text-[#9cadc5] sm:text-lg">
            The moving parts of this site, running. Press them, point at them, or drag through them. The code is open source
            and MIT-licensed.
          </p>

          <ul className="mt-10 grid gap-5 lg:grid-cols-2" aria-label="Components">
            <Part name="Build loop" code="components/ui/BuildLoop.tsx" what="How I work, as one light: it goes round each step, then runs back along the wire to start again.">
              <div className="relative w-fit font-mono text-[0.66rem] select-none [--n8wire:280px] min-[360px]:text-[0.74rem] sm:text-[0.9rem] sm:[--n8wire:335px]">
                <BuildLoop />
              </div>
            </Part>

            <Part name="Section heading" code="components/wire/HeadingWires.tsx" what="The same light runs round the icon and along the wire once, when you scroll to a section.">
              <HeadingDemo>
                <SectionMark icon={<BubblingFlask />} title="The Lab" />
              </HeadingDemo>
            </Part>

            <Part name="Live dots" code="components/wire/LiveDots.tsx" wide flush what="Currents of dots with something alive in them. It follows you, and answers when you press. Pick who is in there.">
              <div className="min-w-0 self-end pt-6">
                <LiveDots />
              </div>
            </Part>

            <Part name="Tabs that play" code="components/wire/PlayTabs.tsx" what="The frame springs to the one you pick, and each icon does its own thing. Press the same one to play it again.">
              <TabsDemo />
            </Part>

            <Part name="Lit button" code="components/wire/LitButton.tsx" what="Point at it or press it, and it lifts off a lit edge.">
              <LitButton href="/builds">See the full build log</LitButton>
            </Part>

            <Part name="Tool card" code="components/wire/ToolCardLights.tsx" wide what="One light goes round the card from its icon, and the icon answers: the key turns, the tag swings, the needle jumps, the clapper claps.">
              <ul className="grid w-full gap-4 sm:grid-cols-2">
                {CARDS.map((tool) => (
                  <li key={tool.id}>
                    <BuiltToolCard tool={tool} heading="h3" />
                  </li>
                ))}
              </ul>
            </Part>

            <Part name="Working icons" code="components/ui/PartIcons.tsx" wide what="Each section of the homepage has an icon doing its job: the flask bubbles, the scroll unrolls, the pot simmers, the hammer strikes.">
              <Reveal>
                <ul className="grid grid-cols-3 gap-x-6 gap-y-8 sm:grid-cols-6 sm:gap-x-12">
                  {ICONS.map(({ name, icon }) => (
                    <li key={name} className="flex flex-col items-center gap-3 text-center text-sm text-slate-400">
                      <span aria-hidden="true" className="text-cyan-300">
                        {icon}
                      </span>
                      {name}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </Part>
          </ul>
        </div>
        <ToolCardLights />
      </main>
    </div>
  )
}
