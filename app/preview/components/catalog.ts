import type { Control, ExampleMeta, Values } from '@/lib/kit/address'

/**
 * The library's examples (/preview/components): each one is a component the site itself
 * uses, and each variation is something that component really does. The stages that run
 * them are in examples.tsx; this file is only their names, words and settings, so the
 * address and the notes (lib/kit) can be tested without a browser.
 */
export interface Example extends ExampleMeta {
  /** One or two sentences on what it does and how to try it. */
  what: string
  /** The component's file in the repository, for the Code link. */
  code: (values: Values) => string
}

const choice = (key: string, label: string, ...options: string[]): Control => ({ kind: 'choice', key, label, options })

export const ICONS = ['Flask', 'Scroll', 'Star', 'Puzzle', 'Pot', 'Hammer'] as const
export const SECTIONS = ['The Lab', 'Notions', 'People', 'Loadout'] as const
export const TOOLS = ['pass-env', 'release-kit', 'devguard', 'demo-kit', 'dotfiles'] as const

export const EXAMPLES: readonly Example[] = [
  {
    id: 'lit-button',
    name: 'Lit button',
    group: 'Components',
    what: 'Point at it, press it, or tab to it, and it lifts off a lit edge with its arrow going ahead.',
    code: () => 'components/wire/LitButton.tsx',
    controls: [
      choice('label', 'Label', 'Build log', 'Notes'),
      { kind: 'range', key: 'lift', label: 'Lift', min: 1, max: 8, step: 1, initial: 3, unit: 'px' },
    ],
  },
  {
    id: 'tabs',
    name: 'Tabs that play',
    group: 'Components',
    what: 'The frame springs to the one you pick, and each icon does its own thing. Press the same one to play it again.',
    code: () => 'components/wire/PlayTabs.tsx',
    controls: [choice('tab', 'Tab', 'Pool', 'HVAC', 'Landscaping', 'Roofing'), choice('spring', 'Spring', 'Standard', 'Tight', 'Loose')],
  },
  {
    id: 'tool-card',
    name: 'Tool card',
    group: 'Components',
    what: 'One light goes round the card from its icon, and the icon answers: the key turns, the tag swings, the needle jumps, the clapper claps, the shield braces.',
    code: () => 'components/wire/ToolCardLights.tsx',
    controls: [choice('tool', 'Tool', ...TOOLS)],
  },
  {
    id: 'section-heading',
    name: 'Section heading',
    group: 'Components',
    what: "A homepage section's heading. The same light runs round its icon and along the wire once, when you scroll to it.",
    code: () => 'components/wire/HeadingWires.tsx',
    controls: [choice('section', 'Section', ...SECTIONS), choice('line', 'Line under', 'Shown', 'Hidden')],
  },
  {
    id: 'flow-diagram',
    name: 'Flow diagram',
    group: 'Components',
    what: "A case study's flow, drawn from data. Answer yes or no at a question to light the path your answers take.",
    code: () => 'components/case-study/FlowDiagram.tsx',
    controls: [choice('flow', 'Flow', 'Phrases', 'Clipboard')],
  },
  {
    id: 'build-loop',
    name: 'Build loop',
    group: 'Motion',
    what: 'How I work, as one light: it goes round each step, then runs back along the wire to start again.',
    code: () => 'components/ui/BuildLoop.tsx',
    controls: [choice('speed', 'Speed', 'Standard', 'Slow', 'Fast')],
  },
  {
    id: 'live-dots',
    name: 'Live dots',
    group: 'Motion',
    what: 'Currents of dots with something alive in them. It follows you, and answers when you press.',
    code: () => 'components/wire/LiveDots.tsx',
    controls: [choice('who', 'Who is in there', 'Dino', 'Logo', 'Light'), choice('currents', 'Currents', 'Standard', 'Calm', 'Quick')],
  },
  {
    id: 'working-icons',
    name: 'Working icons',
    group: 'Motion',
    what: 'Each homepage section has an icon doing its job: the flask bubbles, the scroll unrolls, the star twinkles, the puzzle snaps, the pot simmers, the hammer strikes.',
    code: (v) => (v.icon === 'Flask' ? 'components/ui/BubblingFlask.tsx' : 'components/ui/PartIcons.tsx'),
    controls: [choice('icon', 'Icon', ...ICONS), { kind: 'range', key: 'size', label: 'Size', min: 16, max: 96, step: 4, initial: 32, unit: 'px' }],
  },
  {
    id: 'fade-up',
    name: 'Fade up',
    group: 'Motion',
    what: 'How blocks arrive: they rise and fade in, once. Below the fold as you scroll to them, above it as the page loads.',
    code: (v) => (v.when === 'On load' ? 'components/ui/FadeIn.tsx' : 'components/ui/Reveal.tsx'),
    controls: [
      choice('when', 'When', 'On scroll', 'On load'),
      { kind: 'range', key: 'stagger', label: 'Stagger', min: 0, max: 0.4, step: 0.05, initial: 0.1, unit: 's' },
    ],
  },
]
