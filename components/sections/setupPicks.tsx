import type { ReactNode } from 'react'
import type { SetupPick } from '@/components/sections/DevSetupPicker'
import { devSetup, harnesses, loadout, toolsIUse } from '@/data/loadout'
import { ai_agents, ai_tools } from '@/data/stack'

/**
 * The preview's dev setup picker (DevSetupPicker.tsx, /preview/sidebar): the
 * pieces of the homepage's dev setup, with the PC and the desk from The gear,
 * each with what the data says about it and nothing more (what I use it for,
 * or what it sits with in My dev setup).
 */
const setupGroups = devSetup.flatMap((tile) => tile.groups)
const setupItems = setupGroups.flatMap((group) => group.items)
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

export const SETUP_PICKS: SetupPick[] = [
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
