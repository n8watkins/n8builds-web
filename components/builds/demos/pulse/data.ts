/**
 * The Pulse demo's sample PC: the figures Pulse 0.8.0 shows on its own sample
 * data (`Sample` in crates/pulse-readings/src/lib.rs of the Pulse repo), so the
 * demo matches the pictures of the app on the same page. Nothing here reads
 * the visitor's PC. Where the demo needs more than the app's default sample
 * (two alerts, a drive with errors), it uses the app's own wording and the
 * figures of its CI pictures (drives-warn, alert-several).
 */

export type Range = '3m' | '1h' | '24h'
export type Sort = 'mem' | 'cpu'

export const RANGES: { id: Range; label: string; ago: string }[] = [
  { id: '3m', label: '3 min', ago: '3 min ago' },
  { id: '1h', label: '1 hour', ago: '1 hour ago' },
  { id: '24h', label: '24 hours', ago: '24 hours ago' },
]

/** An app's letter tile, as Pulse colors it: hsl(hue of the exe's name, 45%, 45%) (view.rs). */
export function hue(name: string): number {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360
  return h
}
export const letterColor = (exe: string) => `hsl(${hue(exe.replace(/\.exe$/, ''))} 45% 45%)`

export interface App {
  id: string
  name: string
  /** The exe, also the second line of the row. */
  exe: string
  processes: number
  /** In RAM and not in RAM, in MB. */
  mem: number
  out: number
  /** Processor, percent. */
  cpu: number
}

export const APPS: App[] = [
  { id: 'chrome', name: 'Google Chrome', exe: 'chrome.exe', processes: 24, mem: 2150, out: 640, cpu: 6.4 },
  { id: 'code', name: 'Visual Studio Code', exe: 'Code.exe', processes: 11, mem: 1300, out: 380, cpu: 3.6 },
  { id: 'discord', name: 'Discord', exe: 'Discord.exe', processes: 6, mem: 622, out: 210, cpu: 1.9 },
  { id: 'obs', name: 'OBS Studio', exe: 'obs64.exe', processes: 1, mem: 410, out: 0, cpu: 1.6 },
  { id: 'spotify', name: 'Spotify', exe: 'Spotify.exe', processes: 5, mem: 329, out: 150, cpu: 0.9 },
  { id: 'explorer', name: 'Windows Explorer', exe: 'explorer.exe', processes: 1, mem: 184, out: 60, cpu: 0.4 },
]

/** The WSL machine's row: first in the list, a button that opens its card. */
export const WSL = {
  name: 'WSL (Linux)',
  detail: 'Linux VM · 3 dev servers · 5 agents',
  short: '3 servers',
  mem: 3482,
  cpu: 1.3,
  limits: {
    mem: { used: '3.4 GB', of: '16 GB', f: 3.4 / 16 },
    cpu: { used: '0.2 busy', of: '14', f: 0.2 / 14 },
    swap: { used: '1.2 GB', of: '4 GB', f: 1.2 / 4 },
  },
}

/** A product mark (Simple Icons, CC0) or a letter tile. */
export type Mark = 'claude' | 'openai' | 'vscode' | 'next' | 'docker' | 'chrome' | 'python' | { letter: string; color: string }

export interface LinuxProgram {
  name: string
  mark: Mark
  /** A coding-agent session: 2 busy (green dot), 1 idle (grey dot). */
  state?: 1 | 2
  age?: string
  port?: string
  mem: string
  cpu: string
}

/** The Linux programs, agents first; the card shows five, More the rest. */
export const LINUX: LinuxProgram[] = [
  { name: 'Claude Code · pulse', mark: 'claude', state: 2, age: '2h 10m', mem: '420 MB', cpu: '1.0%' },
  { name: 'Codex CLI · api-server', mark: 'openai', state: 2, mem: '236 MB', cpu: '0.5%' },
  { name: 'Claude Code · shop-site', mark: 'claude', state: 1, mem: '310 MB', cpu: '0.0%' },
  { name: '2 idle agents', mark: 'claude', state: 1, mem: '440 MB', cpu: '0.0%' },
  { name: 'VS Code server ×6', mark: 'vscode', mem: '512 MB', cpu: '0.2%' },
  { name: 'next-server (v16.4.6)', mark: 'next', port: ':3000', mem: '318 MB', cpu: '1.0%' },
  { name: 'rust-analyzer ×2', mark: { letter: 'R', color: '#8a5a44' }, mem: '174 MB', cpu: '0.1%' },
  { name: 'Docker ×3', mark: 'docker', mem: '150 MB', cpu: '0.2%' },
  { name: 'chrome-headless-shell ×4', mark: 'chrome', mem: '120 MB', cpu: '0.6%' },
  { name: 'python3: worker.py ×2', mark: 'python', port: ':8000 +1', mem: '90.0 MB', cpu: '0.1%' },
]

export interface Gpu {
  id: string
  /** On the tile when more than one card is shown. */
  title: string
  name: string
  use: number
  work: string
  vram: string
  short: string
  f: number
  temp: string | null
  hotspot: string | null
}

export const GPUS: Gpu[] = [
  { id: 'rx', title: 'RX 7800 XT', name: 'AMD Radeon RX 7800 XT', use: 14, work: 'compute', vram: '7.9 of 16 GB', short: '7.9/16 GB', f: 7.9 / 16, temp: '52 °C', hotspot: '67 °C' },
  { id: 'rtx', title: 'RTX 4090', name: 'NVIDIA GeForce RTX 4090', use: 72, work: 'compute', vram: '19.5 of 24 GB', short: '19.5/24 GB', f: 19.5 / 24, temp: null, hotspot: null },
]

export interface Drive {
  id: string
  label: string
  model: string
  kind: string
  free: string
  of: string
  /** Used, 0 to 1. */
  f: number
  low?: boolean
  read: string
  write: string
  /** Read and write in MB/s, for the chart. */
  rd: number
  wr: number
  /** NVMe drives report their health; others have no health line. */
  health?: { wear: number; temp: string; errors?: string }
}

export const DRIVES: Drive[] = [
  { id: 'C:', label: 'Windows', model: 'Samsung SSD 990 PRO 1TB', kind: 'NVMe SSD', free: '296 GB', of: '953 GB', f: 657 / 953, read: '1.9 MB/s', write: '782 KB/s', rd: 1.9, wr: 0.76, health: { wear: 6, temp: '39 °C' } },
  { id: 'D:', label: 'Games', model: 'WD_BLACK SN850X 1000GB', kind: 'NVMe SSD', free: '38.0 GB', of: '931 GB', f: 893 / 931, low: true, read: '4.2 MB/s', write: '310 KB/s', rd: 4.2, wr: 0.3, health: { wear: 41, temp: '44 °C', errors: '8 media errors' } },
  { id: 'E:', label: 'Data', model: 'Samsung SSD 870 EVO 2TB', kind: 'SATA SSD', free: '1.1 TB', of: '1.8 TB', f: 743 / 1863, read: '0 MB/s', write: '1.0 MB/s', rd: 0, wr: 1 },
]

export interface Adapter {
  name: string
  kind: 'eth' | 'wifi'
  model: string
  down: string
  up: string
}

export const ADAPTERS: Adapter[] = [
  { name: 'Ethernet', kind: 'eth', model: 'Realtek PCIe 2.5GbE Family Controller', down: '1.3 MB/s', up: '163 KB/s' },
  { name: 'Wi-Fi', kind: 'wifi', model: 'Intel(R) Wi-Fi 6E AX211 160MHz', down: '27.3 KB/s', up: '3.3 KB/s' },
]

export interface Alert {
  title: string
  detail: string
  link: string
  card: 'mem' | 'drive'
}

/** The app's wording (view.rs), for the sample's drive D:. */
export const ALERTS: Alert[] = [
  { title: 'Drive D: almost full', detail: '38.0 GB free of 931 GB, under the 5% warning level', link: 'Open Drives', card: 'drive' },
  { title: 'Drive D: has errors', detail: 'The drive reports 8 media errors; it may be failing', link: 'Open Drives', card: 'drive' },
]

export const MEMORY = {
  totalGb: 32,
  cacheGb: 16.3,
  compressed: 'Compressed 640 MB, holding 2.1 GB of app memory',
  compressedGb: 0.64,
  grew: { name: 'Google Chrome', by: '+880 MB', when: 'in 40 min' },
  grewToo: { name: 'Visual Studio Code', by: '+240 MB', when: 'in 30 min' },
  counts: '312 processes · 4,870 threads',
}

export const PROCESSOR = {
  model: 'AMD Ryzen 7 5800X 8-Core Processor',
  cores: '8 cores · 16 logical processors',
  speed: 'Speed 4.2 GHz · base 3.8 GHz',
  /** Each logical processor's load, as the app's sample spreads it. */
  perCore: Array.from({ length: 16 }, (_, i) => Math.round(8 + 62 * (Math.sin(i * 2.399) * 0.5 + 0.5))),
}

export const DEFAULT_KEYS = ['Alt', 'Shift', 'P']

/* ---------- The live figures: still at tick 0, drifting gently after ---------- */

export interface Live {
  cpu: number
  memGb: number
  netDown: number
  netUp: number
  gpu: Record<string, number>
}

/** The figures at a tick of the demo's clock (2 s each). Tick 0 is the pictures' figures. */
export function liveAt(tick: number): Live {
  const w = Math.sin(tick / 3)
  const w2 = Math.sin(tick / 5 + 1)
  return {
    cpu: Math.round(26 + (tick ? 7 * w + 3 * w2 : 0)),
    memGb: Math.round((13.4 + (tick ? 0.1 * w2 : 0)) * 10) / 10,
    netDown: Math.round((1.3 + (tick ? 0.5 * w : 0)) * 10) / 10,
    netUp: Math.round(166 + (tick ? 40 * w2 : 0)),
    gpu: { rx: Math.round(14 + (tick ? 5 * w2 : 0)), rtx: Math.round(72 + (tick ? 6 * w : 0)) },
  }
}

/* ---------- History: seeded, so every view draws the same lines ---------- */

function seeded(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const series = (n: number, seed: number, f: (t: number, r: () => number) => number) => {
  const r = seeded(seed)
  return Array.from({ length: n }, (_, i) => f(i / (n - 1), r))
}

export type ChartKey = 'cpu' | 'mem' | 'gpu-rx' | 'gpu-rtx' | 'net-down' | 'net-up' | `drive-${'rd' | 'wr'}-${string}`

const SERIES: Record<string, Record<Range, number[]>> = {}
function make(key: string, seed: number, f: (t: number, r: () => number, range: Range) => number, end: number) {
  SERIES[key] = {} as Record<Range, number[]>
  for (const [i, range] of (['3m', '1h', '24h'] as Range[]).entries()) {
    const v = series(90, seed + i * 101, (t, r) => f(t, r, range))
    v[v.length - 1] = end
    SERIES[key][range] = v
  }
}
make('cpu', 7, (t, r, g) => Math.max(4, 26 + (g === '24h' ? 14 : 8) * Math.sin(t * (g === '3m' ? 9 : 23)) + (r() - 0.5) * 14), 26)
make('mem', 11, (t, r, g) => (g === '24h' ? 9.5 + 3.9 * Math.min(1, t * 1.6) : 13.1 + 0.3 * t) + (r() - 0.5) * 0.25, 13.4)
make('gpu-rx', 13, (t, r) => Math.max(1, 14 + 4 * Math.sin(t * 11) + (r() - 0.5) * 6), 14)
make('gpu-rtx', 17, (t, r) => Math.max(1, 72 + 3 * Math.sin(t * 7) + (r() - 0.5) * 6), 72)
make('net-down', 19, (t, r) => Math.max(0.05, 1.2 + 0.25 * Math.sin(t * 13) + (r() - 0.5) * 0.5), 1.9)
make('net-up', 23, (t, r) => Math.max(0.02, 0.16 + (r() - 0.5) * 0.06), 0.17)
for (const [i, d] of DRIVES.entries()) {
  make(`drive-rd-${d.id}`, 29 + i, (t, r) => Math.max(0, (d.rd + 0.3) * (0.6 + 0.8 * Math.abs(Math.sin(t * 7 + i))) + (r() < 0.06 ? r() * 4 : 0)), d.rd)
  make(`drive-wr-${d.id}`, 37 + i, (t, r) => Math.max(0, (d.wr + 0.15) * (0.5 + 0.8 * Math.abs(Math.sin(t * 5 + i))) + (r() < 0.05 ? r() * 2 : 0)), d.wr)
}

export const history = (key: string, range: Range): number[] => SERIES[key][range]

/** The tiles' sparklines: about the last 90 seconds, so they start part way across, as in the app's pictures. */
export const sparkSeed = {
  cpu: series(14, 41, (t, r) => 26 + 6 * Math.sin(t * 6) + (r() - 0.5) * 3),
  mem: series(14, 43, (t, r) => 13.35 + (r() - 0.5) * 0.04),
}
