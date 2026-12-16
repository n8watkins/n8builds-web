/**
 * A desktop app's web demo pack: the app's real window (Slint) built for the
 * browser at each release and published to demos.n8builds.dev (owner,
 * 2026-12-12: the demo is built from the app's source on every release, not a
 * hand-written copy). Each app has `<app>/latest.json`, cached five minutes,
 * naming its newest versioned folder, whose files never change. This module
 * reads and checks that manifest; WasmDemo.tsx loads what it names.
 *
 * The bucket answers only https://n8builds.dev and https://www.n8builds.dev
 * (CORS), so on localhost or a preview host the pack does not load and the
 * demo shows its poster with the failure note. Tests stub the whole origin
 * (tests/e2e/demo-pack.ts).
 */

/** Where the packs live. */
export const DEMOS_ORIGIN = 'https://demos.n8builds.dev'

export type Look = 'system' | 'light' | 'dark' | 'contrast'

/** What `<app>/latest.json` says, as far as the page needs it. */
export interface DemoPack {
  version: string
  /** The versioned folder's absolute address, ending in a slash. */
  base: string
  /** The ES module to import (its default export starts the demo). */
  entry: string
  canvas: { id: string; width: number; height: number }
  scenes: { id: string; title: string }[]
  looks: Look[]
  /** The events the demo dispatches on its canvas when it is ready or has failed. */
  events: { ready: string; error: string }
  /** Pictures of its first scene, per look. */
  poster: { light: string; dark: string }
  /** About how much the visitor downloads to start it (the brotli sizes of its files), in bytes. */
  bytes: number
}

const LOOKS: readonly Look[] = ['system', 'light', 'dark', 'contrast']

// Names and paths inside the pack: plain segments only, never another origin or a step up.
const SEGMENT = /^[A-Za-z0-9._+-]+$/
const relativePath = (p: unknown): p is string =>
  typeof p === 'string' && p.length > 0 && p.split('/').every((s) => SEGMENT.test(s) && s !== '.' && s !== '..')

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Checks a parsed latest.json for `app` and returns what the page needs, or
 * null when anything it relies on is missing or points outside the app's own
 * folder on the demos origin. A pack that names a width but no height (Pulse's
 * 0.9.1) takes `fallbackHeight`, the height the build's page already reserves.
 */
export function readPack(app: string, json: unknown, origin = DEMOS_ORIGIN, fallbackHeight?: number): DemoPack | null {
  if (!SEGMENT.test(app) || !isRecord(json) || !isRecord(json.demo)) return null
  const { path } = json
  const demo = json.demo
  if (typeof path !== 'string' || !path.endsWith('/') || !relativePath(path.slice(0, -1))) return null
  // The folder is the app's own: `<app>/<version>/`.
  const [folder, version, ...rest] = path.slice(0, -1).split('/')
  if (folder !== app || !version || rest.length > 0) return null
  if (!relativePath(demo.entry) || !String(demo.entry).endsWith('.js')) return null

  const canvas = demo.canvas
  if (!isRecord(canvas) || typeof canvas.id !== 'string' || !SEGMENT.test(canvas.id)) return null
  const width = canvas.width
  const height = canvas.maxHeight ?? canvas.height ?? fallbackHeight
  if (typeof width !== 'number' || typeof height !== 'number' || width <= 0 || height <= 0) return null

  const scenes = Array.isArray(demo.scenes)
    ? demo.scenes.filter((s): s is { id: string; title: string } => isRecord(s) && typeof s.id === 'string' && typeof s.title === 'string')
    : []
  const looks = Array.isArray(demo.looks) ? demo.looks.filter((l): l is Look => LOOKS.includes(l as Look)) : []

  const events = Array.isArray(demo.events) ? demo.events.filter((e): e is string => typeof e === 'string') : []
  const ready = events.find((e) => e.endsWith('-ready')) ?? `${app}-demo-ready`
  const error = events.find((e) => e.endsWith('-error')) ?? `${app}-demo-error`

  const poster = demo.poster
  if (!isRecord(poster) || !relativePath(poster.light) || !relativePath(poster.dark)) return null

  const files = Array.isArray(demo.files) ? demo.files : []
  // What a visitor's browser fetches to start it: the module, its snippets and the wasm (brotli where the file has a size for it).
  const bytes = files.reduce<number>((sum, f) => {
    if (!isRecord(f) || typeof f.path !== 'string' || !f.path.startsWith('pkg/')) return sum
    const size = typeof f.brotli === 'number' ? f.brotli : typeof f.bytes === 'number' ? f.bytes : 0
    return sum + size
  }, 0)

  return {
    version: typeof json.version === 'string' ? json.version : version,
    base: `${origin}/${path}`,
    entry: demo.entry as string,
    canvas: { id: canvas.id, width, height },
    scenes,
    looks,
    events: { ready, error },
    poster: { light: poster.light as string, dark: poster.dark as string },
    bytes,
  }
}

/** "about 1.6 MB", for the button that starts a demo and its loading note. */
export function downloadSize(bytes: number): string | null {
  if (!(bytes > 0)) return null
  const mb = bytes / 1_000_000
  return mb >= 1 ? `about ${mb.toFixed(1)} MB` : `about ${Math.max(1, Math.round(bytes / 1000))} kB`
}

/**
 * The look the demo should take: the site's theme, or Windows-style High
 * Contrast when the visitor's system forces its colors (and the demo has it).
 */
export function lookFor(theme: string | undefined, forcedColors: boolean, looks: Look[]): Look {
  if (forcedColors && looks.includes('contrast')) return 'contrast'
  return theme === 'light' ? 'light' : 'dark'
}

/**
 * winit, under Slint, leaves its event loop on the web by throwing this on
 * purpose; the demo is running when init rejects with it.
 */
export const isControlFlowException = (e: unknown) => String(e).includes('Using exceptions for control flow')
