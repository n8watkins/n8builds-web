/**
 * The Pulse demo's state and every change to it, as one pure reducer (unit
 * tested in tests/unit/pulse-demo-state.test.ts). It follows Pulse 0.8.0:
 * one card open at a time, More inside it, stars where the last starred item
 * stays, starred items taking turns on their tile, and Settings as shipped.
 * Nothing is saved: a reset is a fresh `initialState()`.
 */
import { ALERTS, DRIVES, GPUS, type Range, type Sort } from './data'

export type CardKey = 'cpu' | 'mem' | 'wsl' | 'gpu' | 'drive' | 'net'
export type TileKey = 'gpu' | 'drive' | 'net'

export interface Settings {
  appearance: 'system' | 'light' | 'dark'
  keepOpen: boolean
  refresh: '2' | '5' | '10'
  detail: 'full' | 'compact'
  long: 'essentials' | 'everything'
  taps: 'open' | 'expand'
  taskManager: 'header' | 'cards' | 'hidden'
  history: Range
  gpuTemp: boolean
  lowMem: boolean
  lowMemLevel: 80 | 85 | 90 | 95
  tiles: Record<TileKey, boolean>
}

export interface DemoState {
  compact: boolean
  open: CardKey | null
  more: boolean
  range: Range
  sort: Sort
  settings: boolean
  alerts: { open: boolean; index: number }
  gpuStars: string[]
  gpuShown: string[]
  driveStars: string[]
  /** Which starred card or drive each tile shows now. */
  turn: { gpu: number; drive: number }
  /** The drive in the Drives chart: the last one picked, else the first starred. */
  chartDrive: string | null
  /** A compact-panel tap that switched to the expanded panel (Compact panel taps: Expand). */
  fromCompact: boolean
  set: Settings
  /** The demo's clock, for the gently drifting figures. */
  tick: number
}

export const initialSettings = (): Settings => ({
  appearance: 'system',
  keepOpen: false,
  refresh: '5',
  detail: 'full',
  long: 'essentials',
  taps: 'open',
  taskManager: 'cards',
  history: '1h',
  gpuTemp: true,
  lowMem: true,
  lowMemLevel: 90,
  tiles: { gpu: true, drive: true, net: true },
})

export const initialState = (): DemoState => ({
  compact: false,
  open: null,
  more: false,
  range: '1h',
  sort: 'mem',
  settings: false,
  alerts: { open: false, index: 0 },
  gpuStars: ['rx'],
  gpuShown: GPUS.map((g) => g.id),
  driveStars: ['C:'],
  turn: { gpu: 0, drive: 0 },
  chartDrive: null,
  fromCompact: false,
  set: initialSettings(),
  tick: 0,
})

export type Action =
  | { type: 'card'; card: CardKey }
  | { type: 'more' }
  | { type: 'range'; range: Range }
  | { type: 'sort'; sort: Sort }
  | { type: 'view' }
  | { type: 'settings'; open: boolean }
  | { type: 'set'; patch: Partial<Settings> }
  | { type: 'star'; kind: 'gpu' | 'drive'; id: string }
  | { type: 'gpuShown'; id: string }
  | { type: 'tile'; tile: TileKey }
  | { type: 'alerts'; open: boolean }
  | { type: 'alertGo'; index: number }
  | { type: 'chartDrive'; id: string }
  | { type: 'turn' }
  | { type: 'tick' }
  | { type: 'escape' }
  | { type: 'scene'; scene: SceneId }

/** The cards Pulse shows: every card Settings has not hidden (one always stays). */
export const shownGpus = (s: DemoState) => GPUS.filter((g) => s.gpuShown.includes(g.id))

/** The starred ones among the shown cards; a lone card is always on the tile. */
export function starredGpus(s: DemoState) {
  const shown = shownGpus(s)
  if (shown.length === 1) return shown
  const starred = shown.filter((g) => s.gpuStars.includes(g.id))
  return starred.length ? starred : [shown[0]]
}

export function starredDrives(s: DemoState) {
  const starred = DRIVES.filter((d) => s.driveStars.includes(d.id))
  return starred.length ? starred : [DRIVES[0]]
}

export const tileGpu = (s: DemoState) => {
  const list = starredGpus(s)
  return list[s.turn.gpu % list.length]
}
export const tileDrive = (s: DemoState) => {
  const list = starredDrives(s)
  return list[s.turn.drive % list.length]
}
export const chartDrive = (s: DemoState) => DRIVES.find((d) => d.id === s.chartDrive) ?? starredDrives(s)[0]

/** The bottom tiles shown (Settings, Show). */
export const bottomTiles = (s: DemoState): TileKey[] => (['gpu', 'drive', 'net'] as TileKey[]).filter((k) => s.set.tiles[k])

/** Dense cards: always in the compact panel, and in the expanded one with Detail cards: Compact. */
export const dense = (s: DemoState) => s.compact || s.set.detail === 'compact'

function openCard(s: DemoState, card: CardKey): DemoState {
  // A tap on the open card's tile closes it; any other opens that one alone,
  // on the range Settings picks ("History opens on").
  if (s.open === card) {
    if (s.fromCompact) return { ...s, compact: true, fromCompact: false, open: null, more: false }
    return { ...s, open: null, more: false }
  }
  if (s.compact && s.set.taps === 'expand') {
    return { ...s, compact: false, fromCompact: true, open: card, more: false, range: s.set.history, alerts: { ...s.alerts, open: false } }
  }
  return { ...s, open: card, more: false, range: s.set.history, alerts: { ...s.alerts, open: false } }
}

function star(s: DemoState, kind: 'gpu' | 'drive', id: string): DemoState {
  if (kind === 'gpu') {
    const shown = shownGpus(s).map((g) => g.id)
    if (shown.length < 2 || !shown.includes(id)) return s
    const current = starredGpus(s).map((g) => g.id)
    const on = current.includes(id)
    // The tile always shows at least one: the last star stays.
    if (on && current.length === 1) return s
    const next = on ? current.filter((x) => x !== id) : [...current, id]
    return { ...s, gpuStars: next, turn: { ...s.turn, gpu: 0 } }
  }
  const current = starredDrives(s).map((d) => d.id)
  const on = current.includes(id)
  if (on && current.length === 1) return s
  const next = on ? current.filter((x) => x !== id) : [...current, id]
  return { ...s, driveStars: next, turn: { ...s.turn, drive: 0 } }
}

function gpuShown(s: DemoState, id: string): DemoState {
  const shown = s.gpuShown.includes(id)
  // At least one card stays shown.
  if (shown && s.gpuShown.length === 1) return s
  const next = shown ? s.gpuShown.filter((x) => x !== id) : GPUS.map((g) => g.id).filter((g) => g === id || s.gpuShown.includes(g))
  return { ...s, gpuShown: next, turn: { ...s.turn, gpu: 0 } }
}

function setSettings(s: DemoState, patch: Partial<Settings>): DemoState {
  const set = { ...s.set, ...patch }
  let next: DemoState = { ...s, set }
  if (patch.history) next.range = patch.history
  if (patch.long) next.more = false
  // Switching taps back to "Open there" returns a card opened from the compact panel there.
  if (patch.taps === 'open' && s.fromCompact) next = { ...next, compact: true, fromCompact: false, open: null, more: false }
  return next
}

function tile(s: DemoState, key: TileKey): DemoState {
  const tiles = { ...s.set.tiles, [key]: !s.set.tiles[key] }
  // A hidden tile's card closes with it.
  const open = s.open === key && !tiles[key] ? null : s.open
  return { ...s, set: { ...s.set, tiles }, open, more: open ? s.more : false }
}

export function reducer(s: DemoState, a: Action): DemoState {
  switch (a.type) {
    case 'card':
      return openCard(s, a.card)
    case 'more':
      return s.open ? { ...s, more: !s.more } : s
    case 'range':
      return { ...s, range: a.range }
    case 'sort':
      return { ...s, sort: a.sort }
    case 'view':
      return { ...s, compact: !s.compact, open: null, more: false, fromCompact: false, alerts: { ...s.alerts, open: false } }
    case 'settings':
      return { ...s, settings: a.open, alerts: { ...s.alerts, open: false } }
    case 'set':
      return setSettings(s, a.patch)
    case 'star':
      return star(s, a.kind, a.id)
    case 'gpuShown':
      return gpuShown(s, a.id)
    case 'tile':
      return tile(s, a.tile)
    case 'alerts':
      return { ...s, alerts: { ...s.alerts, open: a.open } }
    case 'alertGo': {
      const alert = ALERTS[a.index]
      const closed = { ...s, alerts: { ...s.alerts, open: false } }
      if (!alert || s.open === alert.card) return closed
      // The Drives tile may be hidden; the link then has nowhere to open.
      if (alert.card === 'drive' && !s.set.tiles.drive) return closed
      return openCard(closed, alert.card)
    }
    case 'chartDrive':
      return { ...s, chartDrive: a.id }
    case 'turn':
      // One 5 s clock: the alert line and the tiles with several starred items take turns.
      return {
        ...s,
        alerts: s.alerts.open ? s.alerts : { ...s.alerts, index: (s.alerts.index + 1) % ALERTS.length },
        turn: { gpu: (s.turn.gpu + 1) % starredGpus(s).length, drive: (s.turn.drive + 1) % starredDrives(s).length },
      }
    case 'tick':
      return { ...s, tick: s.tick + 1 }
    case 'scene':
      return sceneState(s, a.scene)
    case 'escape':
      // Esc closes the innermost thing: the alert list, then Settings, then the open card.
      if (s.alerts.open) return { ...s, alerts: { ...s.alerts, open: false } }
      if (s.settings) return { ...s, settings: false }
      if (s.open) return openCard(s, s.open)
      return s
  }
}

/** Whether Esc would close something (so the page's own Esc is left alone otherwise). */
export const escapable = (s: DemoState) => s.alerts.open || s.settings || s.open !== null

/**
 * The named states the build page's feature list puts the demo in (hover, focus
 * or tap on a feature): each is the panel as it looks when that feature is at
 * work. `panel` is the starting state.
 */
export type SceneId = 'panel' | 'history' | 'wsl' | 'alerts' | 'pins' | 'update' | 'compact'

export const SCENES: readonly SceneId[] = ['panel', 'history', 'wsl', 'alerts', 'pins', 'update', 'compact']

/**
 * The state for a scene, built from the starting state, not from wherever the
 * visitor had taken the demo: a scene always looks the same. Only the demo's
 * clock and the theme the visitor picked carry over, so the figures do not jump
 * and a dark panel stays dark.
 */
export function sceneState(from: DemoState, scene: SceneId): DemoState {
  const base: DemoState = { ...initialState(), tick: from.tick, set: { ...initialSettings(), appearance: from.set.appearance } }
  switch (scene) {
    case 'panel':
      return base
    case 'history':
      return { ...base, open: 'mem', range: '24h' }
    case 'wsl':
      return { ...base, open: 'wsl' }
    case 'alerts':
      return { ...base, alerts: { open: true, index: 0 } }
    case 'pins':
      // Three starred drives take turns on the Drives tile; the card lists them all.
      return { ...base, open: 'drive', driveStars: DRIVES.map((d) => d.id) }
    case 'update':
      return { ...base, settings: true }
    case 'compact':
      return { ...base, compact: true }
  }
}
