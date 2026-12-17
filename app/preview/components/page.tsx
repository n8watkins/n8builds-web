import type { Metadata } from 'next'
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
import ComponentWorkbench, { type Example } from './ComponentWorkbench'

// The site's own components, each one running (owner, 2026-12-16: "I want to be able to see the
// component card page"). Every card imports the component the site uses, never a copy of it.
// Unlisted until the owner has seen it: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Components | n8builds',
  robots: { index: false, follow: false },
}

export const revalidate = 21600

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
  const examples: Example[] = [
    {
      id: 'build-loop',
      name: 'Build loop',
      code: 'components/ui/BuildLoop.tsx',
      description: 'How I work, as one light: it goes round each step, then runs back along the wire to start again.',
      demo: (
        <div className="relative w-fit font-mono text-[0.66rem] select-none [--n8wire:280px] min-[360px]:text-[0.74rem] sm:text-[0.9rem] sm:[--n8wire:335px]">
          <BuildLoop />
        </div>
      ),
    },
    {
      id: 'section-heading',
      name: 'Section heading',
      code: 'components/wire/HeadingWires.tsx',
      description: 'The same light runs round the icon and along the wire once, when you scroll to a section.',
      demo: (
        <HeadingDemo>
          <SectionMark icon={<BubblingFlask />} title="The Lab" />
        </HeadingDemo>
      ),
    },
    {
      id: 'live-dots',
      name: 'Live dots',
      code: 'components/wire/LiveDots.tsx',
      description: 'Currents of dots with something alive in them. It follows you, and answers when you press. Pick who is in there.',
      flush: true,
      demo: (
        <div className="min-w-0 self-end pt-6">
          <LiveDots />
        </div>
      ),
    },
    {
      id: 'tabs-that-play',
      name: 'Tabs that play',
      code: 'components/wire/PlayTabs.tsx',
      description: 'The frame springs to the one you pick, and each icon does its own thing. Press the same one to play it again.',
      demo: <TabsDemo />,
    },
    {
      id: 'lit-button',
      name: 'Lit button',
      code: 'components/wire/LitButton.tsx',
      description: 'Point at it or press it, and it lifts off a lit edge.',
      demo: <LitButton href="/builds">See the full build log</LitButton>,
    },
    {
      id: 'tool-card',
      name: 'Tool card',
      code: 'components/wire/ToolCardLights.tsx',
      description: 'One light goes round the card from its icon, and the icon answers: the key turns, the tag swings, the needle jumps, the clapper claps.',
      demo: (
        <>
          <ul className="grid w-full gap-4 sm:grid-cols-2">
            {CARDS.map((tool) => (
              <li key={tool.id}>
                <BuiltToolCard tool={tool} heading="h3" />
              </li>
            ))}
          </ul>
          <ToolCardLights />
        </>
      ),
    },
    {
      id: 'working-icons',
      name: 'Working icons',
      code: 'components/ui/PartIcons.tsx',
      description: 'Each section of the homepage has an icon doing its job: the flask bubbles, the scroll unrolls, the pot simmers, the hammer strikes.',
      demo: (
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
      ),
    },
  ]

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
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-50 sm:text-4xl">Components</h1>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-[#9cadc5] sm:text-base">
            Pick a moving part of the site and try it out. The code is open source and MIT-licensed.
          </p>
          <ComponentWorkbench examples={examples} defaultId="live-dots" />
        </div>
      </main>
    </div>
  )
}
