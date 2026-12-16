import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { builds } from '@/data/builds'
import { DEMOS } from '@/components/builds/demos/registry'
import { ALERTS, DRIVES, liveAt } from '@/components/builds/demos/pulse/data'
import {
  SCENES,
  bottomTiles,
  sceneState,
  type SceneId,
  escapable,
  initialState,
  reducer,
  starredDrives,
  starredGpus,
  tileDrive,
  tileGpu,
  type Action,
  type DemoState,
} from '@/components/builds/demos/pulse/state'

/** The Pulse demo's state (components/builds/demos/pulse/state.ts), as Pulse 0.8.0 behaves. */
const run = (...actions: Action[]): DemoState => actions.reduce(reducer, initialState())

describe('the Pulse demo', () => {
  it('opens a card on one click and closes it on the next, one card at a time', () => {
    let s = run({ type: 'card', card: 'mem' })
    expect(s.open).toBe('mem')
    s = reducer(s, { type: 'card', card: 'gpu' })
    expect(s.open).toBe('gpu')
    s = reducer(s, { type: 'card', card: 'gpu' })
    expect(s.open).toBeNull()
  })

  it('folds More away when its card closes or another opens', () => {
    let s = run({ type: 'card', card: 'cpu' }, { type: 'more' })
    expect(s.more).toBe(true)
    s = reducer(s, { type: 'card', card: 'wsl' })
    expect(s.more).toBe(false)
    expect(run({ type: 'more' }).more).toBe(false)
  })

  it('opens every card on the range Settings picks, and keeps a range picked in the card', () => {
    let s = run({ type: 'set', patch: { history: '24h' } }, { type: 'card', card: 'net' })
    expect(s.range).toBe('24h')
    s = reducer(s, { type: 'range', range: '3m' })
    expect(s.range).toBe('3m')
    s = reducer(reducer(s, { type: 'card', card: 'cpu' }), { type: 'card', card: 'cpu' })
    expect(s.range).toBe('24h')
  })

  it('keeps the last star: the tile always shows something', () => {
    let s = initialState()
    expect(starredGpus(s).map((g) => g.id)).toEqual(['rx'])
    s = reducer(s, { type: 'star', kind: 'gpu', id: 'rx' })
    expect(starredGpus(s).map((g) => g.id)).toEqual(['rx'])
    s = reducer(s, { type: 'star', kind: 'gpu', id: 'rtx' })
    s = reducer(s, { type: 'star', kind: 'gpu', id: 'rx' })
    expect(starredGpus(s).map((g) => g.id)).toEqual(['rtx'])
    expect(starredDrives(run({ type: 'star', kind: 'drive', id: 'C:' })).map((d) => d.id)).toEqual(['C:'])
  })

  it('takes turns between the starred items on their tiles, and the alerts in their line', () => {
    let s = run({ type: 'star', kind: 'drive', id: 'D:' }, { type: 'star', kind: 'gpu', id: 'rtx' })
    expect([tileGpu(s).id, tileDrive(s).id, s.alerts.index]).toEqual(['rx', 'C:', 0])
    s = reducer(s, { type: 'turn' })
    expect([tileGpu(s).id, tileDrive(s).id, s.alerts.index]).toEqual(['rtx', 'D:', 1])
    s = reducer(s, { type: 'turn' })
    expect([tileGpu(s).id, tileDrive(s).id, s.alerts.index]).toEqual(['rx', 'C:', 0])
    // An open alert list holds the line still.
    s = reducer(reducer(s, { type: 'alerts', open: true }), { type: 'turn' })
    expect(s.alerts.index).toBe(0)
  })

  it('opens the card an alert links to, and closes the list', () => {
    const s = run({ type: 'alerts', open: true }, { type: 'alertGo', index: 0 })
    expect(ALERTS[0].card).toBe('drive')
    expect(s.open).toBe('drive')
    expect(s.alerts.open).toBe(false)
  })

  it('hides a graphics card everywhere but always keeps one shown', () => {
    let s = run({ type: 'gpuShown', id: 'rx' })
    expect(starredGpus(s).map((g) => g.id)).toEqual(['rtx'])
    s = reducer(s, { type: 'gpuShown', id: 'rtx' })
    expect(s.gpuShown).toEqual(['rtx'])
  })

  it('switches panels with the view button, closing any card', () => {
    const s = run({ type: 'card', card: 'mem' }, { type: 'view' })
    expect(s.compact).toBe(true)
    expect(s.open).toBeNull()
  })

  it('with Compact panel taps: Expand, opens the card in the expanded panel and goes back on close', () => {
    let s = run({ type: 'view' }, { type: 'set', patch: { taps: 'expand' } }, { type: 'card', card: 'gpu' })
    expect([s.compact, s.open]).toEqual([false, 'gpu'])
    s = reducer(s, { type: 'card', card: 'gpu' })
    expect([s.compact, s.open]).toEqual([true, null])
  })

  it('hides a bottom tile with Show, and closes its card', () => {
    const s = run({ type: 'card', card: 'net' }, { type: 'tile', tile: 'net' })
    expect(bottomTiles(s)).toEqual(['gpu', 'drive'])
    expect(s.open).toBeNull()
  })

  it('closes the innermost thing on Esc: the alert list, then Settings, then the card', () => {
    let s = run({ type: 'card', card: 'cpu' }, { type: 'settings', open: true }, { type: 'alerts', open: true })
    expect(escapable(s)).toBe(true)
    s = reducer(s, { type: 'escape' })
    expect([s.alerts.open, s.settings, s.open]).toEqual([false, true, 'cpu'])
    s = reducer(s, { type: 'escape' })
    expect([s.settings, s.open]).toEqual([false, 'cpu'])
    s = reducer(s, { type: 'escape' })
    expect(s.open).toBeNull()
    expect(escapable(s)).toBe(false)
  })

  it("shows the app's own sample figures before the clock moves", () => {
    expect(liveAt(0)).toMatchObject({ cpu: 26, memGb: 13.4, netDown: 1.3, netUp: 166, gpu: { rx: 14, rtx: 72 } })
    expect(Math.abs(liveAt(7).cpu - 26)).toBeLessThan(12)
  })

  it('is named by its build, and every named demo has a loader and a still of its own size', () => {
    const withDemo = builds.filter((b) => b.demo)
    expect(withDemo.map((b) => b.slug)).toEqual(['scribe', 'pulse', 'traybay'])
    for (const b of withDemo) {
      expect(DEMOS[b.demo!.id], b.slug).toBeTypeOf('function')
      expect(existsSync(`public${b.demo!.still.src}`), b.slug).toBe(true)
    }
  })
})

/** The scenes the build page's feature list puts the demo in (hover, focus or tap on a feature). */
describe('the Pulse demo scenes', () => {
  const scene = (id: SceneId, from: DemoState = initialState()) => reducer(from, { type: 'scene', scene: id })

  it('panel: the expanded panel as it starts, nothing open', () => {
    expect(scene('panel', run({ type: 'card', card: 'cpu' }, { type: 'view' }))).toEqual(initialState())
  })

  it('history: the memory card open on its 24 hour range', () => {
    const s = scene('history')
    expect([s.open, s.range, s.compact]).toEqual(['mem', '24h', false])
  })

  it('wsl: the WSL card open', () => {
    expect(scene('wsl').open).toBe('wsl')
  })

  it('alerts: the alert list open on the title row, with no card open', () => {
    const s = scene('alerts')
    expect([s.alerts.open, s.open, s.settings]).toEqual([true, null, false])
  })

  it('pins: the Drives card open with every drive starred, so they take turns on the tile', () => {
    const s = scene('pins')
    expect(s.open).toBe('drive')
    expect(starredDrives(s).length).toBeGreaterThan(1)
    expect(tileDrive(reducer(s, { type: 'turn' })).id).not.toBe(tileDrive(s).id)
  })

  it('update: Settings open, where the demo has its "Pulse 0.8.0 is available" Install row', () => {
    const s = scene('update')
    expect([s.settings, s.open]).toEqual([true, null])
  })

  it('compact: the compact panel, and the start scene takes it back to the expanded one', () => {
    const s = scene('compact')
    expect([s.compact, s.open]).toEqual([true, null])
    expect(scene('panel', s).compact).toBe(false)
  })

  it('always starts from the start state, not from where the visitor had taken the demo', () => {
    const wandered = run({ type: 'card', card: 'net' }, { type: 'star', kind: 'drive', id: 'D:' }, { type: 'set', patch: { detail: 'compact' } }, { type: 'settings', open: true })
    for (const id of SCENES) {
      const s = sceneState(wandered, id)
      expect(s.set.detail, id).toBe('full')
      expect(s.driveStars, id).toEqual(id === 'pins' ? DRIVES.map((d) => d.id) : ['C:'])
    }
  })

  it('keeps the demo clock and the theme the visitor picked, so the figures do not jump', () => {
    const from = run({ type: 'set', patch: { appearance: 'dark' } }, { type: 'tick' }, { type: 'tick' })
    for (const id of SCENES) {
      const s = sceneState(from, id)
      expect([s.tick, s.set.appearance], id).toEqual([2, 'dark'])
    }
  })

  it('is named by a feature on every build that has a demo, with no screenshots in its list', () => {
    for (const b of builds.filter((x) => x.demo)) {
      const scenes = (b.highlights ?? []).filter((h) => h.scene)
      expect(scenes.length, b.slug).toBeGreaterThan(0)
      for (const h of b.highlights ?? []) expect(h.shot, `${b.slug}: ${h.title}`).toBeUndefined()
    }
    // Pulse's own; Scribe's are checked in scribe-demo-state.test.ts.
    for (const b of builds.filter((x) => x.demo?.id === 'pulse')) {
      const scenes = (b.highlights ?? []).filter((h) => h.scene)
      expect(scenes.map((h) => h.scene)).toEqual(expect.arrayContaining(['panel', 'history', 'wsl', 'alerts', 'pins', 'update', 'compact']))
      for (const h of scenes) {
        expect(SCENES, `${b.slug}: ${h.title}`).toContain(h.scene)
        if (h.leave) expect(SCENES).toContain(h.leave)
      }
    }
  })
})
