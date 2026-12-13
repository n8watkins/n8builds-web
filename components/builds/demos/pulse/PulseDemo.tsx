'use client'

/**
 * A working copy of Pulse's tray panel (Pulse 0.8.0) on fixed sample data,
 * for its build page: the expanded and compact panels, every card, the
 * alerts, stars and turns, and Settings. It reads nothing from the visitor's
 * PC, makes no network calls and saves nothing. Controls that would act on a
 * real PC (Task Manager, Windows settings, Start with Windows, the shortcut,
 * the update) are present but only say so.
 *
 * Ported from the round 11 web copy of the panel (pulse-expand-round11.html)
 * and corrected toward the app (apps/native/ui/panel.slint). Mounted by
 * AppDemoFrame, which scales it, pauses it and resets it.
 */
import localFont from 'next/font/local'
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type Dispatch } from 'react'
import { ALERTS, APPS, DEFAULT_KEYS, DRIVES, WSL, liveAt, sparkSeed } from './data'
import { AppIcon, CardBody, Chevron, fmtMb, inert } from './Cards'
import { Spark } from './Chart'
import { Icon, Logo, NetIcon, Tux } from './icons'
import { SettingsLayer } from './Settings'
import { SCENES, bottomTiles, escapable, initialState, reducer, shownGpus, tileDrive, tileGpu, type Action, type CardKey, type DemoState, type SceneId, type TileKey } from './state'
import type { DemoProps } from '../types'
import './pulse-demo.css'

// The app's display face for figures (OFL, from the Pulse repo), loaded with the demo only.
const grotesk = localFont({
  src: './fonts/SpaceGrotesk-700.ttf',
  weight: '700',
  variable: '--pd-display',
  display: 'swap',
  preload: false,
  fallback: ['Inter', 'system-ui', 'sans-serif'],
})

const NAME: Record<CardKey, string> = { cpu: 'Processor', mem: 'Memory', wsl: 'WSL (Linux)', gpu: 'Graphics', drive: 'Drives', net: 'Network' }
const PANEL_W = 380

function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(query).matches,
    () => false,
  )
}

export default function PulseDemo({ active, onReady, scene }: DemoProps) {
  const [s, dispatch] = useReducer(reducer, undefined, initialState)
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const systemDark = useMedia('(prefers-color-scheme: dark)')
  const dark = s.set.appearance === 'dark' || (s.set.appearance === 'system' && systemDark)
  const rootRef = useRef<HTMLDivElement>(null)
  const scRef = useRef<HTMLDivElement>(null)
  const gearRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const alertRef = useRef<HTMLButtonElement>(null)
  const focusAfter = useRef<string | null>(null)
  const prevOpen = useRef<CardKey | null>(null)
  const [fading, setFading] = useState(false)

  useEffect(() => onReady?.(), [onReady])

  // A scene the page's feature list asks for. It puts the demo in that state without taking the
  // focus (the visitor is pointing at the list, not at the panel), and a scene seen already is not replayed.
  const sceneSeen = useRef(0)
  const quiet = useRef(false)
  useEffect(() => {
    if (!scene || scene.n === sceneSeen.current) return
    sceneSeen.current = scene.n
    if (!SCENES.includes(scene.id as SceneId)) return
    quiet.current = true
    dispatch({ type: 'scene', scene: scene.id as SceneId })
    // The update's row is near the end of Settings: scroll Settings (not the page) to it.
    if (scene.id === 'update')
      requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>('.sbody')?.scrollTo({ top: 99999, behavior: reduced ? 'auto' : 'smooth' }))
  }, [scene, reduced])
  // The focus ring is for the keyboard: the root says so with data-kbd from the last key (not a
  // bare modifier) until the next pointer or touch press. A browser's own :focus-visible is not
  // enough: a script that focuses a control with nothing focused, as the code below does after a
  // click, makes some browsers draw the ring on a control that was clicked.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const key = (e: KeyboardEvent) => {
      if (!['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) root.dataset.kbd = ''
    }
    const pointer = () => delete root.dataset.kbd
    document.addEventListener('keydown', key, true)
    document.addEventListener('pointerdown', pointer, true)
    document.addEventListener('mousedown', pointer, true)
    document.addEventListener('touchstart', pointer, true)
    return () => {
      document.removeEventListener('keydown', key, true)
      document.removeEventListener('pointerdown', pointer, true)
      document.removeEventListener('mousedown', pointer, true)
      document.removeEventListener('touchstart', pointer, true)
    }
  }, [])

  // The figures drift gently, every 2 s, while the demo is on screen and motion is welcome.
  const moving = active && !reduced
  useEffect(() => {
    if (!moving) return
    const id = setInterval(() => dispatch({ type: 'tick' }), 2000)
    return () => clearInterval(id)
  }, [moving])
  // The tiles' sparklines: the seed, then a sample per tick, the last 24 kept.
  const spark = useMemo(() => {
    const ticks = Array.from({ length: Math.min(24, s.tick) }, (_, i) => liveAt(s.tick - Math.min(24, s.tick) + 1 + i))
    return {
      cpu: [...sparkSeed.cpu, ...ticks.map((l) => l.cpu)].slice(-24),
      mem: [...sparkSeed.mem, ...ticks.map((l) => l.memGb)].slice(-24),
    }
  }, [s.tick])

  // One 5 s clock: the alert line and the tiles with several starred items take turns, with a short fade.
  useEffect(() => {
    if (!moving || s.settings) return
    let fade: ReturnType<typeof setTimeout>
    const id = setInterval(() => {
      setFading(true)
      fade = setTimeout(() => {
        dispatch({ type: 'turn' })
        setFading(false)
      }, 250)
    }, 5000)
    return () => {
      clearInterval(id)
      clearTimeout(fade)
      setFading(false)
    }
  }, [moving, s.settings])

  // Settings takes the focus when it opens and gives it back to the gear when it closes.
  const wasSettings = useRef(false)
  useEffect(() => {
    if (s.settings) {
      if (!quiet.current) closeRef.current?.focus({ preventScroll: true })
    } else if (!quiet.current && wasSettings.current && rootRef.current?.contains(document.activeElement ?? null) === false) gearRef.current?.focus({ preventScroll: true })
    wasSettings.current = s.settings
  }, [s.settings])
  // Quiet only for the commit a scene made: whatever the visitor does next behaves as usual.
  useEffect(() => {
    quiet.current = false
  }, [s])

  // After a change that swaps the element under the focus (a panel switch), focus its new copy.
  useEffect(() => {
    const k = focusAfter.current
    if (!k) return
    focusAfter.current = null
    const el = rootRef.current?.querySelector<HTMLElement>(`[data-k="${k}"]`)
    if (el && (document.activeElement === document.body || !rootRef.current?.contains(document.activeElement))) el.focus({ preventScroll: true })
  })

  // An opened card comes into view: a bottom card shows the Processor and Memory tiles whole
  // above it; any other card scrolls so its tile and as much of it as fits are in view.
  useEffect(() => {
    const sc = scRef.current
    if (!sc) return
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth'
    const opened = prevOpen.current !== s.open
    prevOpen.current = s.open
    if (!s.open) return
    if (s.open === 'gpu' || s.open === 'drive' || s.open === 'net') {
      sc.scrollTo({ top: 0, behavior })
      return
    }
    // A Processor or Memory card opens at the top, directly under its tile, which it is joined to.
    if (opened && (s.open === 'cpu' || s.open === 'mem')) {
      sc.scrollTo({ top: 0, behavior })
      return
    }
    const t = setTimeout(
      () => {
        // The Processor and Memory tiles sit above the scrolling area, so their card is its own top.
        const card = sc.querySelector<HTMLElement>(`[data-d="${s.open}"]`)
        const tile = sc.querySelector<HTMLElement>(`[data-k="${s.open}"]`) ?? card
        if (!tile || !card) return
        // The frame may scale the panel down: rectangles are scaled, scrollTop is not.
        const k = sc.getBoundingClientRect().height / sc.clientHeight || 1
        const top = (el: HTMLElement) => (el.getBoundingClientRect().top - sc.getBoundingClientRect().top) / k + sc.scrollTop
        // With More open, what More shows comes into view, as far as keeping its own button in view.
        const more = s.more ? card.querySelector<HTMLElement>('.mrow') : null
        const A = more ? top(more) : top(tile)
        const B = top(card) + card.getBoundingClientRect().height / k
        const target = Math.min(Math.max(sc.scrollTop, B - sc.clientHeight), A)
        if (Math.abs(target - sc.scrollTop) > 1) sc.scrollTo({ top: target, behavior })
      },
      reduced ? 0 : 220,
    )
    return () => clearTimeout(t)
  }, [s.open, s.more, s.compact, reduced])

  const act = useCallback((a: Action) => {
    if (a.type === 'card' || a.type === 'view' || a.type === 'alertGo') {
      const el = document.activeElement as HTMLElement | null
      focusAfter.current = el?.dataset.k ?? null
    }
    dispatch(a)
  }, [])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Escape') return
    if (tip.current) {
      hideTip()
      return
    }
    if (!escapable(s)) return
    e.preventDefault()
    e.stopPropagation()
    const back = s.alerts.open ? alertRef.current : s.settings ? gearRef.current : s.open ? rootRef.current?.querySelector<HTMLElement>(`[data-k="${s.open}"]`) : null
    dispatch({ type: 'escape' })
    if (rootRef.current?.contains(document.activeElement)) requestAnimationFrame(() => back?.focus({ preventScroll: true }))
  }

  // The alert list closes on a click anywhere else.
  useEffect(() => {
    if (!s.alerts.open) return
    const close = (e: PointerEvent) => {
      if (!(e.target as Element).closest?.('.alx, .aldd')) dispatch({ type: 'alerts', open: false })
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [s.alerts.open])

  /* ---------- tips ---------- */
  const tipEl = useRef<HTMLDivElement>(null)
  const tip = useRef<HTMLElement | null>(null)
  const tipTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [tipText, setTipText] = useState<string | null>(null)
  const clipped = (el: HTMLElement) => el.scrollWidth > el.clientWidth + 1
  function hideTip() {
    clearTimeout(tipTimer.current)
    tip.current = null
    setTipText(null)
  }
  function showTip(el: HTMLElement) {
    const text = el.dataset.tip ?? (clipped(el) ? el.textContent?.trim() : null)
    if (!text) return
    clearTimeout(tipTimer.current)
    tip.current = el
    setTipText(text)
  }
  useLayoutEffect(() => {
    const t = tipEl.current
    const el = tip.current
    const root = rootRef.current
    if (!t || !el || !root) return
    const R = root.getBoundingClientRect()
    const k = R.width / PANEL_W || 1
    const r = el.getBoundingClientRect()
    const tw = t.offsetWidth
    const th = t.offsetHeight
    const cx = (r.left - R.left + r.width / 2) / k
    const above = (r.top - R.top) / k - th - 6
    const x = Math.min(Math.max(4, cx - tw / 2), PANEL_W - tw - 4)
    const y = above < 4 ? (r.bottom - R.top) / k + 6 : above
    t.style.transform = `translate(${x}px, ${y}px)`
  }, [tipText])
  // A name cut short with "..." can be reached by Tab, to read it in full.
  useLayoutEffect(() => {
    for (const el of rootRef.current?.querySelectorAll<HTMLElement>('.tt') ?? []) {
      if (clipped(el)) el.tabIndex = 0
      else el.removeAttribute('tabindex')
    }
  })
  const TIPS = '[data-tip], .tt'
  const tipHandlers = {
    onPointerOver: (e: React.PointerEvent) => {
      if (e.pointerType === 'touch') return
      const el = (e.target as Element).closest<HTMLElement>(TIPS)
      if (!el || el === tip.current) return
      clearTimeout(tipTimer.current)
      if (el.dataset.tip) tipTimer.current = setTimeout(() => showTip(el), 400)
      else showTip(el)
    },
    onPointerOut: (e: React.PointerEvent) => {
      const el = (e.target as Element).closest<HTMLElement>(TIPS)
      if (el && !el.contains(e.relatedTarget as Node | null)) hideTip()
    },
    onFocus: (e: React.FocusEvent) => {
      const el = (e.target as Element).closest<HTMLElement>(TIPS)
      if (el && el.matches(':focus-visible') && rootRef.current?.dataset.kbd !== undefined) showTip(el)
    },
    onBlur: () => hideTip(),
    onClick: (e: React.MouseEvent) => {
      const el = (e.target as Element).closest<HTMLElement>(TIPS)
      if (!el) return
      // A demo-only control says so when pressed, by mouse, touch or keyboard.
      if (el.hasAttribute('data-inert')) {
        showTip(el)
        tipTimer.current = setTimeout(hideTip, 2600)
        return
      }
      // A phone has no hover: a tap shows the tip of something that is not a control.
      if ((e.nativeEvent as PointerEvent).pointerType === 'touch' && !el.closest('button, a')) {
        if (tip.current === el) hideTip()
        else {
          showTip(el)
          tipTimer.current = setTimeout(hideTip, 3500)
        }
      }
    },
    onScroll: () => hideTip(),
  }

  return (
    <div
      ref={rootRef}
      className={`pd ${grotesk.variable}`}
      data-theme={dark ? 'dark' : 'light'}
      onKeyDown={onKeyDown}
      onScrollCapture={tipHandlers.onScroll}
      onPointerOver={tipHandlers.onPointerOver}
      onPointerOut={tipHandlers.onPointerOut}
      onFocus={tipHandlers.onFocus}
      onBlur={tipHandlers.onBlur}
      onClick={tipHandlers.onClick}
    >
      <Panel s={s} dispatch={act} fading={fading} spark={spark} scRef={scRef} gearRef={gearRef} closeRef={closeRef} alertRef={alertRef} dark={dark} />
      {tipText && (
        <div ref={tipEl} className="tip" role="tooltip">
          {tipText}
        </div>
      )}
    </div>
  )
}

function Panel({
  s,
  dispatch,
  fading,
  spark,
  scRef,
  gearRef,
  closeRef,
  alertRef,
  dark,
}: {
  s: DemoState
  dispatch: Dispatch<Action>
  fading: boolean
  spark: typeof sparkSeed
  scRef: React.RefObject<HTMLDivElement | null>
  gearRef: React.RefObject<HTMLButtonElement | null>
  closeRef: React.RefObject<HTMLButtonElement | null>
  alertRef: React.RefObject<HTMLButtonElement | null>
  dark: boolean
}) {
  const c = s.compact
  const live = liveAt(s.tick)
  const tiles = bottomTiles(s)
  const cardW = c ? 342 : 338
  const open = (k: CardKey) => s.open === k
  // The area under the tiles is scrolled: an open top card is then away from its tile, which rounds its corners.
  const [scrolled, setScrolled] = useState(false)
  const joined = (k: CardKey) => open(k) && !scrolled
  const tap = (k: CardKey) => ({
    'data-k': k,
    'aria-expanded': open(k),
    'aria-controls': `pd-card-${k}`,
    onClick: () => dispatch({ type: 'card', card: k }),
  })

  const drawer = (k: CardKey, where: 'top' | 'list' | 'bottom') => {
    let joinTop = null
    let joinBottom = null
    let radius: React.CSSProperties = {}
    // Pulse keeps the Processor and Memory tiles pinned above the scrolling area, so their
    // card opens as the area's first item, right under its tile: a joiner of the tile's width
    // in the open color runs down from the tile, and the card's corner there is square.
    if (where === 'top') {
      const left = k === 'mem'
      const w = c ? 177 : 175
      joinTop = (
        <div className="jn tj" aria-hidden="true">
          <i style={{ left: left ? w + 8 : 0, width: w }} />
        </div>
      )
      radius = k === 'cpu' ? { borderTopLeftRadius: 0 } : { borderTopRightRadius: 0 }
    }
    if (where === 'bottom') {
      const n = tiles.length
      const i = tiles.indexOf(k as TileKey)
      const gap = c ? 6 : 8
      const w = ((c ? 362 : 358) - (n - 1) * gap) / n
      joinBottom = (
        <div className={`jn ${c ? 'cj' : ''}`} aria-hidden="true">
          <i style={{ left: i * (w + gap), width: w }} />
        </div>
      )
      radius = n > 1 && i === 0 ? { borderBottomLeftRadius: 0 } : n > 1 && i === n - 1 ? { borderBottomRightRadius: 0 } : {}
    }
    const isOpen = open(k)
    const body = <CardBody card={k} s={s} dispatch={dispatch} width={cardW} />
    return (
      <div
        id={`pd-card-${k}`}
        className={`drw ${where === 'list' ? 'lst' : where === 'bottom' ? 'btm' : 'tp'} ${c || s.set.detail === 'compact' ? 'dc' : ''} ${isOpen ? 'open' : ''}`}
        data-d={k}
        inert={!isOpen}
        role="group"
        aria-label={`${NAME[k]} details`}
      >
        <div className="in">
          {joinTop}
          <div className="db" style={radius}>
            {where === 'bottom' ? <div className="dbs">{isOpen && body}</div> : isOpen && body}
          </div>
          {joinBottom}
        </div>
      </div>
    )
  }

  /* header */
  const alert = ALERTS[s.alerts.index % ALERTS.length]
  const tmHeader = s.set.taskManager === 'header'
  const header = (
    <div className="top">
      <span className="logo">
        <Logo />
      </span>
      <span className="ttl">Pulse</span>
      <div className="cwarn" style={{ right: c ? (tmHeader ? 127 : 100) : tmHeader ? 140 : 108 }}>
        <button
          ref={alertRef}
          type="button"
          className="alx"
          aria-expanded={s.alerts.open}
          aria-controls="pd-alerts"
          aria-label={`${ALERTS.length} problems, showing ${s.alerts.index + 1}: ${alert.title}. Show all problems`}
          onClick={() => dispatch({ type: 'alerts', open: !s.alerts.open })}
        >
          <i />
          <span className={`alt ${fading && !s.alerts.open ? 'fade' : ''}`}>{alert.title}</span>
          <span className="alc">
            {s.alerts.index + 1}/{ALERTS.length}
          </span>
          <span className="alv" aria-hidden="true">
            <Icon.chevron />
          </span>
        </button>
      </div>
      {s.alerts.open && (
        <div className="aldd" id="pd-alerts" role="region" aria-label="Current problems">
          {ALERTS.map((a, i) => (
            <div key={a.title} className={`alr ${i === s.alerts.index ? 'cur' : ''}`}>
              <i />
              <span className="alh">{a.title}</span>
              <button type="button" className="go" onClick={() => dispatch({ type: 'alertGo', index: i })}>
                {a.link} ›
              </button>
              <span className="ald tt">{a.detail}</span>
            </div>
          ))}
        </div>
      )}
      <div className="ctl">
        {tmHeader && (
          <button type="button" className="ib" aria-label="Open Task Manager" {...inert('opens Task Manager')}>
            <Icon.taskManager />
          </button>
        )}
        <button type="button" className="ib" data-k="view" aria-label={c ? 'Switch to the expanded view' : 'Switch to the compact view'} data-tip={c ? 'Expanded view' : 'Compact view'} onClick={() => dispatch({ type: 'view' })}>
          {c ? <Icon.toExpanded /> : <Icon.toCompact />}
        </button>
        <button ref={gearRef} type="button" className="ib" aria-label="Settings" aria-expanded={s.settings} data-tip="Settings" onClick={() => dispatch({ type: 'settings', open: !s.settings })}>
          <Icon.gear />
        </button>
        <button type="button" className="ib" aria-label="Hide Pulse" {...inert('hides the panel until you click the tray icon')}>
          <Icon.close />
        </button>
      </div>
    </div>
  )

  /* the Processor and Memory tiles */
  const memPct = Math.round((live.memGb / 32) * 100)
  const duo = (
    <div className="duo">
      {c ? (
        <>
          <button type="button" className={`mini tap ol ${open('cpu') ? 'on' : ''} ${joined('cpu') ? 'jt' : ''}`} {...tap('cpu')}>
            <span className="sq" style={{ background: 'var(--cpu)' }} />
            <span className="lab">Processor</span>
            <Chevron />
            <span className="big">{live.cpu}%</span>
            <Spark className="sp" values={spark.cpu} max={100} color="var(--cpu)" width={79} height={24} />
          </button>
          <button type="button" className={`mini tap ol ${open('mem') ? 'on' : ''} ${joined('mem') ? 'jt' : ''}`} {...tap('mem')}>
            <span className="sq" style={{ background: 'var(--mem)' }} />
            <span className="lab">Memory</span>
            <Chevron />
            <span className="big mem">{live.memGb.toFixed(1)} GB</span>
            <Spark className="sp" values={spark.mem} max={32} color="var(--mem)" width={79} height={24} />
          </button>
        </>
      ) : (
        <>
          <button type="button" className={`hero tap ol ${open('cpu') ? 'on' : ''} ${joined('cpu') ? 'jt' : ''}`} {...tap('cpu')}>
            <span className="sq" style={{ background: 'var(--cpu)' }} />
            <span className="lab">Processor</span>
            <Chevron />
            <span className="big">{live.cpu}%</span>
            <Spark className="sp" values={spark.cpu} max={100} color="var(--cpu)" width={155} height={26} />
            <span className="sub">8 cores · up 3d 4h</span>
          </button>
          <button type="button" className={`hero tap ol ${open('mem') ? 'on' : ''} ${joined('mem') ? 'jt' : ''}`} {...tap('mem')}>
            <span className="sq" style={{ background: 'var(--mem)' }} />
            <span className="lab">Memory</span>
            <Chevron />
            <span className="big">{live.memGb.toFixed(1)} GB</span>
            <Spark className="sp" values={spark.mem} max={32} color="var(--mem)" width={155} height={26} />
            <span className="sub">of 32 GB · {memPct}%</span>
          </button>
        </>
      )}
    </div>
  )

  /* Top apps: WSL first, then the apps by memory or processor */
  const bySort = s.sort === 'cpu' ? [...APPS].sort((a, b) => b.cpu - a.cpu) : APPS
  const val = (a: { mem: number; cpu: number }) => (s.sort === 'cpu' ? a.cpu : a.mem)
  const maxVal = Math.max(val(WSL), ...APPS.map(val))
  const shownApps = c ? bySort.slice(0, 5) : bySort
  const barColor = s.sort === 'cpu' ? 'var(--cpu)' : 'var(--mem)'
  const fmt = (a: { mem: number; cpu: number }) => (s.sort === 'cpu' ? `${a.cpu.toFixed(1)}%` : fmtMb(a.mem))
  const bar = (f: number) => (
    <div className="bar" aria-hidden="true">
      <i style={{ width: `${(f * 100).toFixed(1)}%`, background: barColor }} />
    </div>
  )
  const list = (
    <div className="list" role="list" aria-label="Top apps">
      <div role="listitem">
        {c ? (
          <button type="button" className={`crow tap ${open('wsl') ? 'on' : ''}`} {...tap('wsl')}>
            <span className="ic" aria-hidden="true">
              <Tux />
            </span>
            <span className="nmw">
              <span className="nm">{WSL.name}</span>
              <small>{WSL.short}</small>
              <Chevron />
            </span>
            {bar(val(WSL) / maxVal)}
            <span className="val">{fmt(WSL)}</span>
          </button>
        ) : (
          <button type="button" className={`row tap ${open('wsl') ? 'on' : ''}`} {...tap('wsl')}>
            <span className="ic" aria-hidden="true">
              <Tux />
            </span>
            <span className="nmw">
              <span className="nm">{WSL.name}</span>
              <Chevron />
            </span>
            <span className="val">{fmt(WSL)}</span>
            <span className="sb">
              <span className="nm2">{WSL.detail}</span>
              {bar(val(WSL) / maxVal)}
            </span>
          </button>
        )}
        {drawer('wsl', 'list')}
      </div>
      {shownApps.map((a, i) =>
        c ? (
          <div key={a.id} role="listitem" className={`crow ${i === shownApps.length - 1 ? 'last' : ''}`}>
            <AppIcon exe={a.exe} name={a.name} />
            <span className="nmw">
              <span className="nm tt">{a.name}</span>
            </span>
            {bar(val(a) / maxVal)}
            <span className="val">{fmt(a)}</span>
          </div>
        ) : (
          <div key={a.id} role="listitem" className={`row ${i === shownApps.length - 1 ? 'last' : ''}`}>
            <AppIcon exe={a.exe} name={a.name} />
            <span className="nmw">
              <span className="nm tt">{a.name}</span>
            </span>
            <span className="val">{fmt(a)}</span>
            <span className="sb">
              <span className="nm2">{a.processes > 1 ? `${a.exe} · ${a.processes} processes` : a.exe}</span>
              {bar(val(a) / maxVal)}
            </span>
          </div>
        ),
      )}
    </div>
  )

  /* the bottom tiles */
  const G = tileGpu(s)
  const many = shownGpus(s).length > 1
  const gpuTemp = s.set.gpuTemp ? (G.temp ?? 'N/A') : ''
  const D = tileDrive(s)
  const net = { down: `${live.netDown.toFixed(1)} MB/s`, up: `${live.netUp} KB/s` }
  const fade = fading ? 'fade' : ''
  const gpuUse = live.gpu[G.id]
  const tileFor = (k: TileKey) => {
    if (c) {
      if (k === 'gpu')
        return (
          <button key={k} type="button" className={`ff tap ${open(k) ? 'on' : ''}`} {...tap(k)}>
            <span className={`cyc ${starredMany(s, 'gpu') ? fade : ''}`}>
              <span className="fl">
                <i className="q" style={{ background: 'var(--gpu)' }} />
                <span>{many ? G.title : 'Graphics'}</span>
              </span>
              <span className="fv">
                <span className="num">{gpuUse}%</span>
                {gpuTemp && <small>{gpuTemp}</small>}
              </span>
            </span>
            <Chevron />
          </button>
        )
      if (k === 'drive')
        return (
          <button key={k} type="button" className={`ff tap ${open(k) ? 'on' : ''}`} {...tap(k)}>
            <span className={`cyc ${starredMany(s, 'drive') ? fade : ''}`}>
              <span className="fl">
                <i className="q" style={{ background: 'var(--drv)' }} />
                <span>{D.id} free</span>
              </span>
              <span className="fv">
                <span className="num">{D.free}</span>
              </span>
            </span>
            <Chevron />
          </button>
        )
      return (
        <button key={k} type="button" className={`ff tap ${open(k) ? 'on' : ''}`} {...tap(k)}>
          <span className="fl">
            <i className="q" style={{ background: 'var(--net)' }} />
            <span>Network</span>
            <NetIcon kind="eth" />
          </span>
          <span className="fv">
            <span className="num">↓ {live.netDown.toFixed(1)}</span>
            <small>MB/s</small>
          </span>
          <Chevron />
        </button>
      )
    }
    if (k === 'gpu')
      return (
        <button key={k} type="button" className={`tile tap ${open(k) ? 'on' : ''}`} {...tap(k)}>
          <span className="sq" style={{ background: 'var(--gpu)' }} />
          <Chevron />
          <span className={`cyc ${starredMany(s, 'gpu') ? fade : ''}`}>
            <span className="k">{many ? G.title : 'Graphics'}</span>
            <span className="v">
              <span className="num">{gpuUse}%</span>
              {gpuTemp && <small>{gpuTemp}</small>}
            </span>
            <span className="s">{G.vram}</span>
            <span className="bar" aria-hidden="true">
              <i style={{ width: `${gpuUse}%`, background: 'var(--gpu)' }} />
            </span>
          </span>
        </button>
      )
    if (k === 'drive')
      return (
        <button key={k} type="button" className={`tile tap ${open(k) ? 'on' : ''}`} {...tap(k)}>
          <span className="sq" style={{ background: 'var(--drv)' }} />
          <Chevron />
          <span className={`cyc ${starredMany(s, 'drive') ? fade : ''}`}>
            <span className="k">Drive {D.id} free</span>
            <span className="v">
              <span className="num">{D.free}</span>
            </span>
            <span className="s">{(D.rd + D.wr).toFixed(1)} MB/s</span>
            <span className="bar" aria-hidden="true">
              <i style={{ width: `${D.f * 100}%`, background: D.low ? 'var(--warn)' : 'var(--drv)' }} />
            </span>
          </span>
        </button>
      )
    return (
      <button key={k} type="button" className={`tile tap ${open(k) ? 'on' : ''}`} {...tap(k)}>
        <span className="sq" style={{ background: 'var(--net)' }} />
        <span className="k">
          Network <NetIcon kind="eth" />
        </span>
        <Chevron />
        <span className="v">
          <span className="num">↓ {net.down}</span>
        </span>
        <span className="s">↑ {net.up}</span>
      </button>
    )
  }

  const bottom = tiles.length > 0 && (
    <>
      {(['gpu', 'drive', 'net'] as TileKey[]).map((k) => (tiles.includes(k) ? <div key={k}>{drawer(k, 'bottom')}</div> : null))}
      <div className={c ? 'cro' : 'tri'} style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }}>
        {tiles.map(tileFor)}
      </div>
    </>
  )

  return (
    <section className={`pulse ${c ? 'cmp' : 'exp'}`} aria-label="Pulse panel">
      {s.settings && <SettingsLayer s={s} dispatch={dispatch} closeRef={closeRef} dark={dark} />}
      <div className="pulse-body" inert={s.settings} style={{ display: 'contents' }}>
        {header}
        {duo}
        <div className="scw">
          <div className="sc" ref={scRef} onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0.5)}>
            {drawer('cpu', 'top')}
            {drawer('mem', 'top')}
            <div className="ah">
              <h3>Top apps</h3>
              <div className="seg" role="group" aria-label="Sort top apps by">
                <button type="button" aria-pressed={s.sort === 'mem'} onClick={() => dispatch({ type: 'sort', sort: 'mem' })}>
                  Memory
                </button>
                <button type="button" aria-pressed={s.sort === 'cpu'} onClick={() => dispatch({ type: 'sort', sort: 'cpu' })}>
                  Processor
                </button>
              </div>
            </div>
            {list}
            <div className="endsp" />
          </div>
        </div>
        <div className={c ? 'cbot' : 'bot'}>{bottom}</div>
        {!c && (
          <div className="foot">
            <span className="keys" tabIndex={0} data-tip={`Press ${DEFAULT_KEYS.slice(0, -1).join(', ')} and ${DEFAULT_KEYS.at(-1)} together, from anywhere in Windows`}>
              <span className="kc">
                {DEFAULT_KEYS.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
              </span>
              <span>open or close Pulse</span>
            </span>
            <span>Updated 0s ago</span>
          </div>
        )}
      </div>
    </section>
  )
}

/** Whether a tile takes turns (more than one starred item), so only it fades. */
function starredMany(s: DemoState, kind: 'gpu' | 'drive') {
  if (kind === 'gpu') {
    const shown = shownGpus(s)
    return shown.length > 1 && shown.filter((g) => s.gpuStars.includes(g.id)).length > 1
  }
  return DRIVES.filter((d) => s.driveStars.includes(d.id)).length > 1
}
