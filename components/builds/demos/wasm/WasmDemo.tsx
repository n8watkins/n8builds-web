'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'
import { FiAlertCircle, FiLoader, FiPlay } from 'react-icons/fi'
import type { DemoProps } from '../types'
import { DEMOS_ORIGIN, downloadSize, isControlFlowException, lookFor, readPack, type DemoPack, type Look } from './pack'
import styles from './WasmDemo.module.css'

/**
 * A desktop app's real window, built for the browser from the app's own
 * source at each release (owner, 2026-12-12), as a build page's live demo.
 * Everything it shows comes from the app's pack on demos.n8builds.dev
 * (`<app>/latest.json`, ./pack.ts), so a new release updates the demo with no
 * change here.
 *
 * The pack is about 6 MB of WebAssembly (1.6 MB over the wire), so it is never
 * part of the page: the release's poster, a picture of the first scene, shows
 * first. On a large screen with a mouse it loads by itself once the demo is on
 * screen and the browser is idle, as the other demos do; on a phone or tablet,
 * or with Data Saver on, it waits for the visitor to tap it or a feature that
 * plays a scene, so nobody pays for the download (and the phone for compiling
 * it) without asking. While it loads the poster says so; if it fails, the
 * poster stays with a note, and the page loses nothing.
 *
 * A pack starts once per page (its WebAssembly runs one window, in the
 * `<canvas>` it finds by id), so the canvas and the running module outlive
 * this component: the frame's Reset mounts it again, and it puts the same
 * canvas back and calls the demo's own reset().
 */

interface DemoModule {
  default: () => Promise<unknown>
  set_scene: (id: string) => void
  reset: () => void
  set_look: (look: Look) => void
}

type Status = 'loading' | 'live' | 'failed'

interface Running {
  canvas: HTMLCanvasElement
  status: Status
  started: Promise<DemoModule>
  demo?: DemoModule
}

// One running window per pack, and one read of each app's manifest, per page.
const running = new Map<string, Running>()
const manifests = new Map<string, Promise<DemoPack | null>>()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/** How long the window may take to draw itself once its code has arrived, and to arrive at all. */
const START_TIMEOUT = 20_000
const LOAD_TIMEOUT = 90_000

function fetchPack(app: string, height?: number): Promise<DemoPack | null> {
  let pending = manifests.get(app)
  if (!pending) {
    pending = fetch(`${DEMOS_ORIGIN}/${app}/latest.json`, { mode: 'cors', credentials: 'omit' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => readPack(app, json, DEMOS_ORIGIN, height))
      .catch(() => null)
    manifests.set(app, pending)
    // A failed read may be tried again on the next visit to the page.
    pending.then((p) => p ?? manifests.delete(app))
  }
  return pending
}

/** Starts the pack's window in a new canvas inside `host`. */
function start(pack: DemoPack, host: HTMLElement): Running {
  const canvas = document.createElement('canvas')
  canvas.id = pack.canvas.id
  canvas.width = pack.canvas.width
  canvas.height = pack.canvas.height
  canvas.className = styles.canvas
  canvas.style.width = `${pack.canvas.width}px`
  canvas.style.height = `${pack.canvas.height}px`
  host.appendChild(canvas)

  const run = { canvas, status: 'loading' } as Running
  run.started = new Promise<DemoModule>((resolve, reject) => {
    let loaded: DemoModule | undefined
    let settled = false
    // A slow connection may take a while over the download; once the code is in, the window has START_TIMEOUT to draw.
    let timer = setTimeout(() => done(new Error('The demo took too long to load')), LOAD_TIMEOUT)
    const done = (error?: unknown) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      canvas.removeEventListener(pack.events.ready, onReady)
      canvas.removeEventListener(pack.events.error, onError)
      if (error === undefined && loaded) {
        run.status = 'live'
        run.demo = loaded
        resolve(loaded)
      } else {
        run.status = 'failed'
        canvas.style.visibility = 'hidden'
        reject(error ?? new Error('The demo did not start'))
      }
      notify()
    }
    const onReady = () => {
      if (loaded) done()
    }
    const onError = (e: Event) => done((e as CustomEvent).detail ?? new Error('The demo reported an error'))
    canvas.addEventListener(pack.events.ready, onReady)
    canvas.addEventListener(pack.events.error, onError)

    import(/* webpackIgnore: true */ `${pack.base}${pack.entry}`)
      .then(async (m: DemoModule) => {
        try {
          await m.default()
        } catch (e) {
          if (!isControlFlowException(e)) throw e
        }
        loaded = m
        // The window usually draws itself (and says so) while its code is still starting.
        if (canvas.dataset.failed === 'true') return done(new Error('The demo reported an error'))
        if (canvas.dataset.ready === 'true') return done()
        clearTimeout(timer)
        timer = setTimeout(() => done(new Error('The demo took too long to start')), START_TIMEOUT)
      })
      .catch((e: unknown) => done(e ?? new Error('The demo could not load')))
  })
  // Failure is shown, not thrown.
  run.started.catch(() => {})
  return run
}

/** A media query as state, with nothing on the server. */
function useMedia(query: string): boolean | null {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(query).matches,
    () => null,
  )
}

const saveData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true

export default function WasmDemo({ app, name, height, active, onReady, scene }: DemoProps & { app: string; name: string; height?: number }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [pack, setPack] = useState<DemoPack | null | undefined>(undefined)
  const [asked, setAsked] = useState(false)
  const [idle, setIdle] = useState(false)
  // The running window this component has shown (its first frame drawn in the site's look).
  const [shown, setShown] = useState<Running | null>(null)
  const { resolvedTheme } = useTheme()
  const forced = useMedia('(forced-colors: active)') === true
  // A large screen with a mouse, and no Data Saver: it may load by itself.
  const wide = useMedia('(min-width: 64rem) and (hover: hover) and (pointer: fine)')
  const auto = wide === null ? null : wide && !saveData()
  const look = lookFor(resolvedTheme, forced, pack?.looks ?? [])
  const lookRef = useRef(look)
  useEffect(() => {
    lookRef.current = look
  }, [look])

  const run = useSyncExternalStore(
    subscribe,
    () => (pack ? running.get(pack.base) : undefined),
    () => undefined,
  )
  const status = useSyncExternalStore(
    subscribe,
    () => run?.status,
    () => undefined,
  )
  const demo = status === 'live' ? (run?.demo ?? null) : null
  const phase = !run ? 'poster' : status === 'failed' ? 'failed' : demo && shown === run ? 'live' : 'loading'
  // A feature asking for a scene is the visitor asking for the demo too.
  const wanted = asked || !!scene || (auto === true && active && idle)

  useEffect(() => {
    let current = true
    fetchPack(app, height).then((p) => current && setPack(p))
    return () => {
      current = false
    }
  }, [app, height])

  // Wait for an idle moment on screen before loading by itself, so the page's own work comes first.
  useEffect(() => {
    if (!auto || !active || idle) return
    const later = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200))
    const cancel = window.cancelIdleCallback ?? window.clearTimeout
    const id = later(() => setIdle(true), { timeout: 2000 })
    return () => cancel(id)
  }, [auto, active, idle])

  // Start it once wanted and the manifest is in; or, already running on this page (the frame's
  // Reset, or back to this page), take the same window back, from its start.
  useEffect(() => {
    const host = hostRef.current
    if (!pack || !host) return
    const existing = running.get(pack.base)
    if (existing) {
      if (existing.canvas.parentElement !== host) {
        host.appendChild(existing.canvas)
        existing.demo?.reset()
      }
      return
    }
    if (!wanted) return
    running.set(pack.base, start(pack, host))
    notify()
  }, [pack, wanted])

  // Show it once its first frame is in the site's look.
  useEffect(() => {
    if (!demo || !run || shown === run) return
    demo.set_look(lookRef.current)
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        setShown(run)
        onReady?.()
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [demo, run, shown, onReady])

  // The look follows the site's theme; the scene follows the feature list.
  useEffect(() => {
    demo?.set_look(look)
  }, [demo, look])
  useEffect(() => {
    if (demo && scene) demo.set_scene(scene.id)
  }, [demo, scene])

  const size = pack ? downloadSize(pack.bytes) : null
  const poster = pack ? `${pack.base}${look === 'light' ? pack.poster.light : pack.poster.dark}` : null

  return (
    <div
      className="relative"
      style={{ width: pack?.canvas.width ?? '100%', height: pack?.canvas.height ?? '100%' }}
      data-wasm-demo={app}
      data-state={pack === null ? 'failed' : phase}
      data-version={pack?.version}
      data-auto={auto === null ? undefined : String(auto)}
    >
      {poster && (
        // eslint-disable-next-line @next/next/no-img-element -- the release's own picture on the demos origin, at its real size
        <img
          src={poster}
          alt={phase === 'live' ? '' : `${name}'s window, version ${pack!.version}, on sample data`}
          width={pack!.canvas.width}
          height={pack!.canvas.height}
          decoding="async"
          onLoad={() => onReady?.()}
          className={`absolute top-0 left-0 rounded-[14px] ${styles.fade} ${phase === 'live' ? 'opacity-0' : 'opacity-100'}`}
          data-wasm-poster=""
        />
      )}
      <div
        ref={hostRef}
        className={`absolute top-0 left-0 overflow-hidden rounded-[14px] ${styles.fade} ${phase === 'live' ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        role="group"
        aria-label={`${name}'s window, live on sample data`}
      />

      {phase === 'poster' && pack && auto === false && (
        // The whole picture starts it: a phone-sized target, whatever the scale.
        <button
          type="button"
          onClick={() => setAsked(true)}
          className="group absolute inset-0 flex cursor-pointer items-center justify-center rounded-[14px] bg-slate-950/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          data-wasm-start=""
        >
          <span className="inline-flex min-h-15 flex-col items-center justify-center rounded-2xl bg-linear-to-r from-cyan-500 to-blue-600 px-6 py-2 text-white shadow-lg shadow-cyan-950/40 transition-transform group-hover:scale-[1.03] motion-reduce:transition-none">
            <span className="inline-flex items-center gap-2 text-[1.0625rem] font-semibold">
              <FiPlay aria-hidden className="h-4.5 w-4.5" />
              Start the live demo
            </span>
            {size && <span className="text-[0.8125rem] font-medium text-cyan-50/90">{size}, runs in your browser</span>}
          </span>
        </button>
      )}

      {phase === 'loading' && (
        <p
          role="status"
          className="absolute inset-x-0 bottom-14 mx-auto flex w-fit items-center gap-2 rounded-full border border-white/10 bg-slate-950/85 px-4 py-2 text-sm font-medium text-slate-100 shadow-lg"
        >
          <FiLoader aria-hidden className={`h-4 w-4 text-cyan-300 ${styles.spin}`} />
          Loading the live demo{size ? ` (${size})` : ''}
        </p>
      )}

      {phase === 'failed' && (
        <p
          role="status"
          className="absolute inset-x-3 bottom-14 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-start gap-2 rounded-xl border border-amber-300/25 bg-slate-950/90 px-3.5 py-2 text-sm leading-snug text-slate-200 shadow-lg"
          data-wasm-failed=""
        >
          <FiAlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>The live demo could not load here, so this is a picture of it.</span>
        </p>
      )}
    </div>
  )
}
