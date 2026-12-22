import type { CSSProperties, ReactNode } from 'react'
import Link from 'next/link'
import { FiArrowUpRight } from 'react-icons/fi'
import { LuBackpack, LuServer, LuSparkles, LuSquareTerminal } from 'react-icons/lu'
import SectionMark from '@/components/ui/SectionMark'
import AITechStack from '@/components/features/AITechStack'
import { buildStacks, stackRoles, stackToolIcons, type BuildStack } from '@/data/buildStacks'
import { ai_agents, ai_tools } from '@/data/stack'
import { devSetup, devSetupVideo, harnesses, loadout, toolsIUse } from '@/data/loadout'
import { SiYoutube } from 'react-icons/si'
import HomeToolsIBuilt from '@/components/sections/HomeToolsIBuilt'
import LoadoutPartHeading, { HOME_PART_ACCENTS } from '@/components/sections/LoadoutPartHeading'
import DevSetupShare from '@/components/sections/DevSetupShare'
import { hoverLift, hoverLiftName, hoverLiftTile } from '@/components/ui/hoverLift'
import DevSetupPicker, { type SetupPick } from '@/components/sections/DevSetupPicker'
import { TIGHT_BLEED, TIGHT_RAIL } from '@/components/sections/tight'


// Homepage "stack" section, the homepage's Loadout, in the owner's order
// (2026-12-13: "start with the ai kit. then the tech stack then what ive built
// and then the dev setup as a kinda round off"): the AI kit, my two default
// stacks with what each piece does, the tools I built and use (2026-11-01),
// then a condensed version of my dev setup on /loadout, with each piece's mark
// (round 8 of 2026-11-09). The full generic tech marquee lives on /loadout.

/**
 * The dev setup at a glance: the pieces I touch all day, by their name in My
 * dev setup (data/loadout.tsx, which gives each its mark), with a shorter
 * label where the full one is long. Keep these in that list.
 */
const SETUP_AT_A_GLANCE: { name: string; label?: string }[] = [
  { name: 'Windows 11 Pro', label: 'Windows 11' },
  { name: 'Ubuntu 24.04', label: 'WSL2 Ubuntu' },
  { name: 'Windows Terminal' },
  { name: 'zsh + oh-my-zsh', label: 'zsh' },
  { name: 'tmux' },
  { name: 'herdr' },
  { name: 'Neovim' },
  { name: 'VS Code' },
  { name: 'Claude Code' },
  { name: 'Codex' },
]

const setupItems = devSetup.flatMap((tile) => tile.groups.flatMap((group) => group.items))
const atAGlance = SETUP_AT_A_GLANCE.map(({ name, label }) => {
  const item = setupItems.find((i) => i.name === name)
  if (!item) throw new Error(`${name} is not in My dev setup (data/loadout.tsx)`)
  return { name: label ?? name, icon: item.icon }
})

/**
 * The preview's dev setup picker (DevSetupPicker.tsx): the same pieces, with
 * the PC and the desk from The gear, each with what the data says about it
 * and nothing more (what I use it for, or what it sits with in My dev setup).
 */
const setupGroups = devSetup.flatMap((tile) => tile.groups)
const groupOf = (name: string) => {
  const group = setupGroups.find((g) => g.items.some((i) => i.name === name))
  if (!group) throw new Error(`${name} is not in My dev setup (data/loadout.tsx)`)
  return group
}
const named = (i: { name: string; note?: string }) => (i.note ? `${i.name} (${i.note})` : i.name)
const gearItem = (group: string, name: string) => {
  const item = loadout.find((g) => g.id === group)?.items.find((i) => i.name.startsWith(name))
  if (!item) throw new Error(`${name} is not in The gear (data/loadout.tsx)`)
  return item
}
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1) + (/[.!?]$/.test(s) ? '' : '.')

const SEE_SETUP = { href: '/loadout#dev-setup', label: 'See my dev setup' }
const SEE_GEAR = { href: '/loadout#gear', label: 'See the gear' }

/** A piece of My dev setup: its group, its note, and the rest of its group (or `what`, where the data has a line on it). */
function setupPick(
  id: string,
  name: string,
  label: string,
  { what, link = SEE_SETUP, withLabel = 'Alongside' }: { what?: string; link?: SetupPick['link']; withLabel?: string } = {},
): SetupPick {
  const group = groupOf(name)
  const item = group.items.find((i) => i.name === name)!
  const others = group.items.filter((i) => i !== item).map(named)
  return {
    id,
    label,
    icon: item.icon,
    kind: group.title,
    name: item.name,
    note: item.note,
    what,
    with: what || !others.length ? undefined : { label: withLabel, items: others },
    link,
  }
}

/** A piece of The gear: what I use it for. */
function gearPick(id: string, group: 'rig' | 'desk', name: string, label: string, icon?: ReactNode): SetupPick {
  const item = gearItem(group, name)
  return { id, label, icon: icon ?? item.icon, kind: group === 'rig' ? 'The rig' : 'The desk', name: item.name, what: item.whatFor, link: SEE_GEAR }
}

const harness = (name: string) => sentence(harnesses.find((h) => h.name === name)!.whatFor)

/** Every piece of hardware in the setup: The rig and The desk (data/loadout.tsx). */
const allHardware = loadout.map((g) => ({
  label: g.title,
  items: g.items.map((i) => ({ name: i.name })),
}))

/** Every agent and AI tool: the AI kit's agents, models and tools (data/stack.tsx), and the agent tooling in My dev setup. */
const allAgents = [
  { label: 'Agents and models', items: ai_agents.map((a) => ({ name: a.name })) },
  { label: 'AI tools', items: ai_tools.map((a) => ({ name: a.name })) },
  { label: 'Agent tooling', items: groupOf('no-mistakes').items.map((i) => ({ name: i.name, note: i.note })) },
]

const SETUP_PICKS: SetupPick[] = [
  // The PC's chip wears My dev setup's AMD mark, drawn for these chips.
  gearPick('pc', 'rig', 'AMD Ryzen 7 9700X', 'Ryzen 7 9700X', setupItems.find((i) => i.name === 'AMD Ryzen 7 9700X')?.icon),
  setupPick('windows', 'Windows 11 Pro', 'Windows 11', { withLabel: 'Runs on' }),
  setupPick('wsl', 'Ubuntu 24.04', 'WSL2 Ubuntu', { withLabel: 'Set up with' }),
  setupPick('terminal', 'Windows Terminal', 'Windows Terminal'),
  setupPick('zsh', 'zsh + oh-my-zsh', 'zsh'),
  setupPick('tmux', 'tmux', 'tmux'),
  setupPick('herdr', 'herdr', 'herdr', {
    what: toolsIUse.find((t) => t.id === 'herdr')!.whatFor,
    link: { href: '/loadout#herdr', label: 'More on herdr' },
  }),
  setupPick('neovim', 'Neovim', 'Neovim'),
  setupPick('vscode', 'VS Code', 'VS Code'),
  { ...setupPick('claude-code', 'Claude Code', 'Claude Code', { what: harness('Claude Code'), link: { href: '/loadout#workflow', label: 'How I work with AI' } }), lists: allAgents },
  setupPick('codex', 'Codex', 'Codex', { what: harness('Codex'), link: { href: '/loadout#workflow', label: 'How I work with AI' } }),
  { ...gearPick('monitor', 'desk', 'Acer XV272U', 'Monitor'), lists: allHardware },
  gearPick('keyboard', 'desk', 'Leopold', 'Keyboard'),
  gearPick('mouse', 'desk', 'Razer Cobra', 'Mouse'),
  gearPick('mic', 'desk', 'Fifine', 'Mic'),
]

/** The Quick stack and the Cloudflare stack (data/buildStacks.tsx). */
const defaults = buildStacks.filter((s) => s.id === 'quick' || s.id === 'production')

const ACCENT: Record<BuildStack['accent'], string> = {
  cyan: 'var(--color-wire)',
  blue: '#60a5fa',
  sky: 'var(--color-wire-sky)',
  teal: '#2dd4bf',
  orange: '#fb923c',
}

/** One piece of a stack: its mark, its name and what it does there. */
function StackPiece({ name, role, icon }: { name: string; role?: string; icon?: ReactNode }) {
  return (
    <li className={`group/lift -mx-1.5 -my-1 flex min-w-0 items-center gap-2 rounded-lg px-1.5 py-1 text-sm sm:gap-2.5 ${hoverLift}`} data-default-tool>
      <span
        aria-hidden="true"
        className={`${hoverLiftTile} flex size-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0a1428] sm:size-8 [&_img]:size-4 [&_svg]:size-4`}
      >
        {icon}
      </span>
      <span className="min-w-0 leading-tight">
        <span className={`block font-semibold text-slate-100 ${hoverLiftName}`}>{name}</span>
        {/* The tight phone page shows the names only (owner, 2026-12-17: "less description"). */}
        {role && <span className="block text-[0.8rem] text-muted-blue tight:hidden">{role}</span>}
      </span>
    </li>
  )
}

/**
 * One of my tech stacks: its name and what it is for, then each piece with its
 * mark and what it does there, one line each (round 11 of 2026-11-09: the
 * Cloudflare stack lists its front end too; no footnotes).
 */
function TechStack({ stack }: { stack: BuildStack }) {
  return (
    <article
      aria-labelledby={`default-${stack.id}-title`}
      className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/8 bg-linear-to-b from-white/[0.04] to-white/[0.01] p-5 sm:p-6 tight:p-3.5"
      style={{ '--accent': ACCENT[stack.accent] } as CSSProperties}
    >
      {/* Its colour along the top edge, as on /loadout's stack cards. */}
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-(--accent)/0 via-(--accent)/70 to-(--accent)/0" />
      <h4 id={`default-${stack.id}-title`} className="text-xl font-bold tracking-tight whitespace-nowrap text-slate-50 tight:text-lg">
        {stack.name}
      </h4>
      <p className="mt-0.5 text-sm font-semibold text-(--accent) tight:text-xs">{stack.tagline}</p>
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2.5 sm:gap-x-5 tight:mt-3 tight:gap-y-2" aria-label={`${stack.name}: the code`}>
        {stack.tools.map((tool) => (
          <StackPiece key={tool} name={tool} role={stack.roles?.[tool] ?? stackRoles[tool]} icon={stackToolIcons[tool]} />
        ))}
      </ul>
      {/* What runs it, under its provider's name (round 12 of 2026-11-09). */}
      <h5 className="mt-5 border-t border-white/8 pt-3 font-mono text-[0.68rem] font-bold tracking-label text-(--accent) uppercase tight:mt-3 tight:pt-2" data-stack-host>
        {stack.host ?? 'Runs on'}
      </h5>
      <ul className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2.5 sm:gap-x-5 tight:mt-2 tight:gap-y-2" aria-label={`${stack.name}: ${stack.host ?? 'where it runs'}`}>
        {stack.hosting.map((tool) => (
          <StackPiece key={tool} name={tool} role={stack.roles?.[tool] ?? stackRoles[tool]} icon={stackToolIcons[tool]} />
        ))}
      </ul>
    </article>
  )
}

export default function HomeStack({
  setupPicker = false,
  appsEven = false,
  tight = false,
  appTours = false,
  appClips = false,
}: {
  setupPicker?: boolean
  appsEven?: boolean
  /** The tight phone page (HomePage's `tight`): the AI kit's two rows and the desktop apps' clips under 640px. */
  tight?: boolean
  /** Pulse's and Traybay's clips at every width (HomePage's `appTours`). */
  appTours?: boolean
  /** The three desktop apps as clips of their own windows (HomePage's `appClips`). */
  appClips?: boolean
}) {
  return (
    <section id="loadout" aria-label="My stack" className="py-16 tight:py-3">
      <SectionMark
        icon={<LuBackpack aria-hidden="true" />}
        title="My Loadout"
        action={
          <Link
            href="/loadout"
            className="group flex items-center gap-2 rounded-xl border border-white/12 bg-white/4 px-4 py-2 text-sm font-semibold text-slate-300 transition-all duration-200 hover:scale-[1.02] hover:bg-white/8"
          >
            See the full loadout
            <FiArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        }
      >
        The AI kit and stack I build with, the tools I built for myself, and the setup it all runs on.
      </SectionMark>

      {/* Each part's id is a rail stop (components/sections/HomeSidebar.tsx), in the same order. */}
      <div id="ai-kit" role="group" aria-labelledby="ai-kit-title">
        <LoadoutPartHeading
          id="ai-kit-title"
          icon={<LuSparkles />}
          title="AI kit"
          blurb="The agents, models and tools I build with, in daily use."
          shortBlurb="What I build with, every day."
          accent={HOME_PART_ACCENTS.aiKit}
        />
        <div className="mt-6 tight:mt-3">
          <AITechStack dino tight={tight} />
        </div>
      </div>

      {/* My two tech stacks (round 8 of 2026-11-09; "My tech stacks" since round 9): what each piece does in it. */}
      <div id="default-stack" role="group" aria-labelledby="default-stack-title" className="mt-14 tight:mt-7">
        <LoadoutPartHeading
          id="default-stack-title"
          icon={<LuServer />}
          title="My tech stacks"
          blurb="One to get something up fast, and the one my live apps run on."
          shortBlurb="One for speed, one for live apps."
          accent={HOME_PART_ACCENTS.stacks}
        />
        {/* One sideways rail on the tight phone page (TIGHT_RAIL). */}
        <div className={`mt-6 grid gap-4 md:grid-cols-2 tight:mt-3 ${TIGHT_RAIL} ${TIGHT_BLEED}`}>
          {defaults.map((stack) => (
            <TechStack key={stack.id} stack={stack} />
          ))}
        </div>
      </div>
      <HomeToolsIBuilt appsEven={appsEven} tight={tight} appTours={appTours} appClips={appClips} />

      {/* My dev setup last, as the round-off (owner, 2026-12-13; first from round 3 of 2026-11-02),
           condensed with its marks (round 8 of 2026-11-09). */}
      <div id="my-setup" role="group" aria-labelledby="my-setup-title" data-setup-teaser className="mt-14 tight:mt-7">
        <LoadoutPartHeading
          id="my-setup-title"
          icon={<LuSquareTerminal />}
          title="Dev setup"
          blurb="Windows 11 with WSL2, and Claude Code and Codex running side by side in herdr."
          accent={HOME_PART_ACCENTS.setup}
          action={
            <Link
              href="/loadout#dev-setup"
              className="group inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-cyan-300 sm:min-h-0 underline decoration-cyan-300/30 underline-offset-4 transition-colors hover:text-cyan-200 sm:mt-2"
            >
              See my dev setup
              <FiArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          }
        />
        <div className="mt-6 rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5 tight:mt-3 tight:p-3">
        {/* The preview's picker (owner, 2026-12-13: "a little more interactive"); / keeps the chips. */}
        {setupPicker ? <DevSetupPicker picks={SETUP_PICKS} /> : (
        <ul className="flex flex-wrap gap-2 tight:gap-1.5" aria-label="My dev setup at a glance">
          {atAGlance.map((item) => (
            <li
              key={item.name}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-sm font-semibold text-slate-100 tight:gap-1 tight:px-2 tight:py-0.5 tight:text-xs"
            >
              <span aria-hidden="true" className="flex h-5 min-w-4 items-center justify-center text-slate-300 [&_img]:size-4 [&_img]:rounded-[3px] [&_svg]:size-4">
                {item.icon}
              </span>
              <span className="whitespace-nowrap">{item.name}</span>
            </li>
          ))}
        </ul>
        )}
        {/* The video I recommend for setting up your own (round 8 of 2026-11-09), also under /loadout's setup. */}
        <p className="mt-4 border-t border-white/6 pt-3 text-sm text-muted-blue tight:mt-3 tight:pt-2 tight:text-[13px]">
          Setting up your own?{' '}
          <a
            href={devSetupVideo.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-slate-200 underline decoration-white/20 underline-offset-4 transition-colors hover:text-cyan-200"
          >
            <SiYoutube aria-hidden="true" className="size-3.5 shrink-0 text-[#ff4d6d]" />
            Watch Kun Chen build his from scratch
            <span className="sr-only"> (a video, opens in a new tab)</span>
          </a>
        </p>
        {/* Sharing (round 9 of 2026-11-09): the dotfiles to take home, and Scribe's download. */}
        <DevSetupShare className="mt-4 border-t border-white/6 pt-4 tight:mt-3 tight:pt-2.5" />
        </div>
      </div>
    </section>
  )
}
