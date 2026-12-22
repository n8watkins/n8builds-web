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
    id: 'main-button',
    name: 'Main button',
    group: 'Components',
    what: 'One button to replace the several the site has. It stands on the lit edge, and the edge says how it went: the light runs round it while it works, then it turns green or red. Press it to send.',
    code: () => 'components/kit-parts/MainButton.tsx',
    controls: [choice('kind', 'Kind', 'Primary', 'Secondary', 'Quiet'), choice('icon', 'Icon', 'Shown', 'Hidden'), choice('state', 'State', 'Ready', 'Busy', 'Done', 'Failed')],
  },
  {
    id: 'empty-result',
    name: 'Empty result',
    group: 'Components',
    what: 'For a list with nothing in it. The dino looks about for what is missing, over one line and one way out.',
    code: () => 'components/kit-parts/EmptyResult.tsx',
    controls: [choice('why', 'Why it is empty', 'Search', 'Nothing yet')],
  },
  {
    id: 'not-found',
    name: 'Not found',
    group: 'Components',
    what: 'The 404 page as one piece. The dino is looking for what is missing: the zero, or the page.',
    code: () => 'components/kit-parts/NotFoundPiece.tsx',
    controls: [choice('number', 'Number', 'Zero missing', 'Whole')],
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
  {
    id: 'press',
    name: 'Press',
    group: 'Motion',
    what: 'What you touch goes down and its rim lights, on a finger, a mouse or the keyboard. Hover is the opposite: it lifts, and only under a mouse. Press and hold to see it stay down.',
    code: () => 'components/kit-parts/PressButton.tsx',
    controls: [choice('control', 'Control', 'Button', 'Icon', 'Pill'), choice('strength', 'Strength', 'Standard', 'Light', 'Firm')],
  },
  {
    id: 'sending',
    name: 'Sending',
    group: 'Motion',
    what: 'For a wait nobody can predict. The light goes prompt, build, ship and round again, so it never claims how far along it is, then settles at ship when the answer comes.',
    code: () => 'components/kit-parts/Sending.tsx',
    controls: [choice('outcome', 'Outcome', 'Sent', 'Failed'), choice('wait', 'Wait', '2 s', '0.3 s', '10 s')],
  },
  {
    id: 'recovery',
    name: 'Wait and recovery',
    group: 'Motion',
    what: 'For work whose steps are known. The light stops at the step that failed and says what went wrong. Try again carries on from that step, not from the start.',
    code: () => 'components/kit-parts/Recovery.tsx',
    controls: [choice('stop', 'Stops at', 'Build', 'Prompt', 'Ship'), choice('retry', 'Try again', 'Works', 'Fails once more')],
  },
  {
    id: 'block-progress',
    name: 'Block progress',
    group: 'Motion',
    what: "For progress that is known, in the build log's blocks: a hundred of them, so each one is one percent.",
    code: () => 'components/kit-parts/BlockProgress.tsx',
    controls: [{ kind: 'range', key: 'amount', label: 'Amount', min: 0, max: 100, step: 1, initial: 42, unit: '%' }],
  },
]
