import AITechStack from '@/components/features/AITechStack'
import { HeroBackdrop } from '@/components/sections/HeroV2'
import { BuiltToolCard } from '@/components/sections/LoadoutDevTools'
import BubblingFlask from '@/components/ui/BubblingFlask'
import { ContactInput } from '@/components/ui/ContactInput'
import { ContactTextarea } from '@/components/ui/ContactTextarea'
import TagPill from '@/components/ui/TagPill'
import BuildLoop from '@/components/ui/BuildLoop'
import { HammerIcon, PotIcon, PuzzleIcon, ScrollIcon, StarIcon } from '@/components/ui/PartIcons'
import Reveal from '@/components/ui/Reveal'
import SectionMark from '@/components/ui/SectionMark'
import LitButton from '@/components/wire/LitButton'
import LiveDots from '@/components/wire/LiveDots'
import ToolCardLights from '@/components/wire/ToolCardLights'
import { toolsIBuilt } from '@/data/loadout'
import { BuildLogDemo, HeadingDemo, NavigationDemo, ScrollRevealDemo, TabsDemo } from './demos'
import type { Example } from './ComponentWorkbench'

const ICONS = [
  { name: 'Lab', icon: <BubblingFlask className="h-8 w-8" /> },
  { name: 'Build log', icon: <ScrollIcon className="h-8 w-8" /> },
  { name: 'Featured', icon: <StarIcon className="h-8 w-8" /> },
  { name: 'Extensions', icon: <PuzzleIcon className="h-8 w-8" /> },
  { name: "What's cookin'", icon: <PotIcon className="h-8 w-8" /> },
  { name: 'Tools', icon: <HammerIcon className="h-8 w-8" /> },
]
const CARDS = ['pass-env', 'release-kit', 'devguard', 'demo-kit'].flatMap((id) => toolsIBuilt.filter((t) => t.id === id))

export const examples: Example[] = [
  {
    id: 'tag-pill',
    name: 'Tag pill',
    code: 'components/ui/TagPill.tsx',
    description: 'A small category label used on build pages. Try a tag with a brand mark alongside a text-only tag.',
    demo: <div className="flex flex-wrap gap-2"><TagPill tag="Chrome extension" /><TagPill tag="Developer tools" /></div>,
  },
  {
    id: 'text-input',
    name: 'Text input',
    code: 'components/ui/ContactInput.tsx',
    description: 'The real contact field, with a label, focus styling, and an inline error. Nothing is submitted here.',
    demo: <div className="grid w-full max-w-sm gap-4 px-3"><ContactInput id="kit-email" label="Email" type="email" placeholder="you@example.com" /><ContactInput id="kit-email-invalid" label="Email with an error" type="email" defaultValue="example" error="Enter a valid email address." /></div>,
  },
  {
    id: 'text-area',
    name: 'Text area',
    code: 'components/ui/ContactTextarea.tsx',
    description: 'A labeled multiline field from the contact form. You can type and resize it without sending anything.',
    demo: <div className="w-full max-w-sm px-3"><ContactTextarea id="kit-message" label="Message" placeholder="Try typing here" maxChars={240} /></div>,
  },
  {
    motion: true,
    id: 'build-loop',
    motionOnly: true,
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
    motion: true,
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
    motion: true,
    id: 'live-dots',
    motionOnly: true,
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
    motion: true,
    id: 'tabs-that-play',
    name: 'Tabs that play',
    code: 'components/wire/PlayTabs.tsx',
    description: 'The frame springs to the one you pick, and each icon does its own thing. Press the same one to play it again.',
    demo: <TabsDemo />,
  },
  {
    motion: true,
    id: 'lit-button',
    name: 'Lit button',
    code: 'components/wire/LitButton.tsx',
    description: 'Point at it or press it, and it lifts off a lit edge.',
    demo: <LitButton href="/builds">See the full build log</LitButton>,
  },
  {
    motion: true,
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
    motion: true,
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
  {
    id: 'hero-grid',
    name: 'Hero grid',
    code: 'components/sections/HeroV2.tsx',
    description: 'The homepage backdrop on its own: lights take turns running along the grid.',
    motion: true,
    motionOnly: true,
    demo: (
      <div data-lights-root="" className="relative isolate h-64 w-full overflow-hidden rounded-xl bg-[#081322]">
        <HeroBackdrop />
      </div>
    ),
  },
  {
    id: 'ai-kit-dino',
    name: 'AI Kit dino',
    code: 'components/features/dino/DinoGame.tsx',
    description: 'The real AI Kit marquee and its playable dino. Click or tap the dino to see it react; the tiles pause on hover.',
    motion: true,
    motionOnly: true,
    flush: true,
    demo: <AITechStack dino trackDino={false} />,
  },
  {
    id: 'build-log-card',
    name: 'Build log card',
    code: 'components/build-log/BuildLogCard.tsx',
    description: 'The same chart used on the homepage, with sample data. Focus or hover a day to light it; select it to jump to the readout.',
    motion: true,
    motionOnly: true,
    demo: <BuildLogDemo />,
  },
  {
    id: 'scroll-reveal',
    name: 'Scroll reveal',
    code: 'components/ui/Reveal.tsx',
    description: 'Scroll the panel to see how a section fades up when it comes into view. Reset the panel to try it again.',
    motion: true,
    motionOnly: true,
    demo: <ScrollRevealDemo />,
  },
  {
    id: 'section-nav',
    name: 'Section navigation',
    code: 'components/sections/HomeSidebar.tsx',
    description: 'Try the real homepage rail and its mobile Sections sheet in a small, scrollable page.',
    motion: true,
    motionOnly: true,
    flush: true,
    demo: <NavigationDemo />,
  },
]
