'use client'

/**
 * A working copy of Scribe's window on fixed sample data, for its build page:
 * the title bar, the sidebar with its search, and the Home, History, Words,
 * Models and language, Appearance and Hotkeys pages, with a scripted
 * dictation that plays through the floating pill and lands in History and on
 * Home. It uses no microphone and no audio, reads nothing from the visitor's
 * PC, makes no network calls and saves nothing; Copy writes to the clipboard.
 * Controls that would act on a real PC (window buttons, downloads, files,
 * hotkey capture, playback) are present but only say so.
 *
 * Ported from the app's pages (native/ui/*.slint, which copy
 * app/src/App.tsx and app/src/views) with the in-memory reducer in state.ts in
 * place of the app's backend. Mounted by AppDemoFrame, which scales it,
 * pauses it and resets it. It is always the desktop window: a phone shows it
 * scaled down, to watch, driven by the page's controls outside it.
 */
import Image from 'next/image'
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { LuEraser, LuMic, LuMinus, LuSearch, LuSquare, LuTriangleAlert, LuX } from './icons'
import { NAV, PAGES, pageInfo, type PageId } from './data'
import { ElsewherePage, PAGE_VIEWS } from './pages'
import { Pill } from './Pill'
import { SCENES, initialState, reducer, type SceneId } from './state'
import { COACH } from './coach'
import { paletteOf, themeVars } from './theme'
import type { Ui } from './ui'
import type { DemoProps } from '../types'
import './scribe-demo.css'

const TICK = 100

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

interface Toast {
  id: number
  text: string
  tone: 'info' | 'success'
}
interface Ask {
  title: string
  body: string
  yes: string
  onYes: () => void
}

export default function ScribeDemo({ active, onReady, scene }: DemoProps) {
  const [s, dispatch] = useReducer(reducer, undefined, initialState)
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const rootRef = useRef<HTMLDivElement>(null)
  const mainRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [ask, setAsk] = useState<Ask | null>(null)
  const askFrom = useRef<HTMLElement | null>(null)
  const [said, setSaid] = useState('')
  const [copiedSeq, setCopiedSeq] = useState(-1)
  const [query, setQuery] = useState('')
  const [hit, setHit] = useState(0)
  const [searching, setSearching] = useState(false)

  useEffect(() => onReady?.(), [onReady])

  // A scene the page's feature list asks for (components/builds/demos/scene.tsx). It puts the demo
  // in that state without taking the focus (the visitor is pointing at the list, not the window),
  // and a scene seen already is not replayed.
  // A hands-on scene (a click on a feature on Scribe's page) is set up for the visitor to do, with a prompt at the control to use (coach.ts).
  const sceneSeen = useRef(0)
  const landing = useRef(false)
  // The prompt shows for the latest hands-on request until the visitor takes over (`dropped`).
  const [dropped, setDropped] = useState(0)
  const coach =
    scene?.hands && scene.n !== dropped && SCENES.includes(scene.id as SceneId) ? { id: scene.id as SceneId, focus: scene.hands === 'try', n: scene.n } : null
  useEffect(() => {
    if (!scene || scene.n === sceneSeen.current) return
    sceneSeen.current = scene.n
    if (!SCENES.includes(scene.id as SceneId)) return
    dispatch({ type: 'scene', scene: scene.id as SceneId, hands: !!scene.hands })
    landing.current = true
  }, [scene])

  // After a scene has drawn its page: the top, or for a page taller than the window the part the scene is about (data-scene-spot).
  useLayoutEffect(() => {
    const main = mainRef.current
    if (!landing.current || !main) return
    landing.current = false
    main.scrollTo({ top: 0 })
    const spot = main.querySelector<HTMLElement>('[data-scene-spot]')
    if (!spot || main.scrollHeight <= main.clientHeight) return
    const k = main.getBoundingClientRect().height / main.offsetHeight || 1
    main.scrollTo({ top: (spot.getBoundingClientRect().top - main.getBoundingClientRect().top) / k - 10 })
  }, [s])

  // The hands-on prompt: mark the control to use, put the line beside it, and on a click move the focus there.
  const coachEl = useRef<HTMLDivElement>(null)
  const coachTarget = useRef<HTMLElement | null>(null)
  const placeCoach = useCallback(() => {
    const box = coachEl.current
    const el = coachTarget.current
    const root = rootRef.current
    if (!box || !el || !root) return
    const R = root.getBoundingClientRect()
    const k = R.width / root.offsetWidth || 1
    const r = el.getBoundingClientRect()
    const W = root.offsetWidth
    const H = root.offsetHeight
    // Under the control's left edge when there is room, else above it.
    const below = (r.bottom - R.top) / k + 10
    const y = below + box.offsetHeight < H - 8 ? below : (r.top - R.top) / k - box.offsetHeight - 10
    const x = Math.min(Math.max(8, (r.left - R.left) / k), W - box.offsetWidth - 8)
    box.style.transform = `translate(${x}px, ${y}px)`
  }, [])
  const coachN = coach?.n ?? 0
  useLayoutEffect(() => {
    coachTarget.current?.removeAttribute('data-try-on')
    coachTarget.current = null
    const root = rootRef.current
    if (!coach || !root) return
    const el = root.querySelector<HTMLElement>(COACH[coach.id].target)
    // The scene's page may not be drawn yet (it lands in the next render, which runs this again).
    if (!el) return
    coachTarget.current = el
    el.setAttribute('data-try-on', '')
    placeCoach()
    if (coach.focus) {
      const into = el.matches('button, input, select') ? el : el.querySelector<HTMLElement>('[tabindex="0"], input, button:not([tabindex="-1"]), select')
      into?.focus({ preventScroll: true })
    }
    // A new prompt, or its scene's page arriving; the visitor's own changes drop the prompt first.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coachN, s.page, s.historyTab])
  // Any press or key in the window means the visitor has taken over: the prompt goes.
  const dropCoach = (e: React.PointerEvent | React.KeyboardEvent) => {
    if ('key' in e && (e.key === 'Tab' || e.key === 'Shift')) return
    setDropped(coachN)
  }

  // The focus ring is for the keyboard: data-kbd from the last key (not a bare modifier) to the next press.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const key = (e: KeyboardEvent) => {
      if (!['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) root.dataset.kbd = ''
    }
    const pointer = () => delete root.dataset.kbd
    document.addEventListener('keydown', key, true)
    document.addEventListener('pointerdown', pointer, true)
    return () => {
      document.removeEventListener('keydown', key, true)
      document.removeEventListener('pointerdown', pointer, true)
    }
  }, [])

  // The dictation runs on the demo's own clock, only while the demo is on screen.
  const running = s.dictation.phase !== 'idle'
  useEffect(() => {
    if (!active || !running) return
    const id = setInterval(() => dispatch({ type: 'advance', ms: TICK }), TICK)
    return () => clearInterval(id)
  }, [active, running])

  // Say what the dictation did, for a screen reader.
  const phase = s.dictation.phase
  const dictationSaid =
    phase === 'recording'
      ? 'Dictation started. Sample words are on their way.'
      : phase === 'done'
        ? `Transcribed: ${s.dictation.text}`
        : phase === 'nothing'
          ? 'Nothing heard. Nothing was saved.'
          : ''
  // The pill's Copy says Copied for the dictation it copied.
  const copied = phase === 'done' && copiedSeq === s.seq

  const notify = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((list) => [...list.slice(-2), { id, text, tone }])
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3200)
  }, [])

  const go = useCallback((page: PageId) => {
    dispatch({ type: 'page', page })
    mainRef.current?.scrollTo({ top: 0 })
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }))
  }, [])

  const ui: Ui = {
    notify,
    go,
    confirm: (c) => {
      askFrom.current = document.activeElement as HTMLElement | null
      setAsk(c)
    },
    copy: (text) => {
      const done = () => notify('Copied to clipboard', 'success')
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, () => notify("This browser didn't allow the copy"))
      else notify("This browser didn't allow the copy")
    },
  }

  const closeAsk = useCallback(() => {
    setAsk(null)
    const back = askFrom.current
    requestAnimationFrame(() => {
      if (back && back.isConnected) back.focus({ preventScroll: true })
      else headingRef.current?.focus({ preventScroll: true })
    })
  }, [])

  /* ---------- sidebar search ---------- */
  const q = query.trim().toLowerCase()
  // A page whose name matches comes before one that only mentions the words.
  const hits = q
    ? PAGES.filter((p) => `${p.label} ${p.keywords ?? ''}`.toLowerCase().includes(q)).sort(
        (a, b) => Number(!a.label.toLowerCase().includes(q)) - Number(!b.label.toLowerCase().includes(q)),
      )
    : []
  const choose = (page: PageId) => {
    setQuery('')
    setSearching(false)
    go(page)
  }

  /* ---------- tips ---------- */
  const tipEl = useRef<HTMLDivElement>(null)
  const tip = useRef<HTMLElement | null>(null)
  const tipTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [tipText, setTipText] = useState<string | null>(null)
  const pressedAt = useRef(0)
  const hideTip = () => {
    clearTimeout(tipTimer.current)
    tip.current = null
    setTipText(null)
  }
  const showTip = (el: HTMLElement) => {
    const text = el.dataset.tip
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
    // The frame may scale the demo down: rectangles are scaled, offsets are not.
    const k = R.width / root.offsetWidth || 1
    const r = el.getBoundingClientRect()
    const W = root.offsetWidth
    const cx = (r.left - R.left + r.width / 2) / k
    const above = (r.top - R.top) / k - t.offsetHeight - 7
    const x = Math.min(Math.max(6, cx - t.offsetWidth / 2), W - t.offsetWidth - 6)
    const y = above < 36 ? (r.bottom - R.top) / k + 7 : above
    t.style.transform = `translate(${x}px, ${y}px)`
  }, [tipText])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      searchRef.current?.focus()
      return
    }
    if (e.key !== 'Escape') return
    if (tip.current) {
      hideTip()
      return
    }
    if (ask) {
      e.preventDefault()
      e.stopPropagation()
      closeAsk()
      return
    }
    if (searching && query) {
      e.preventDefault()
      setQuery('')
    }
  }

  const info = pageInfo(s.page)
  const View = PAGE_VIEWS[s.page] ?? ElsewherePage
  const vars = themeVars(paletteOf(s.theme, s.custom)) as CSSProperties
  const d = s.dictation

  return (
    <div
      ref={rootRef}
      className="sd"
      style={vars}
      role="group"
      aria-label="Scribe window"
      data-page={s.page}
      data-theme-name={s.theme}
      onKeyDown={onKeyDown}
      onPointerDownCapture={coach ? dropCoach : undefined}
      onKeyDownCapture={coach ? dropCoach : undefined}
      onPointerOver={(e) => {
        if (e.pointerType === 'touch') return
        const el = (e.target as Element).closest<HTMLElement>('[data-tip]')
        if (!el || el === tip.current) return
        clearTimeout(tipTimer.current)
        tipTimer.current = setTimeout(() => showTip(el), 450)
      }}
      onPointerOut={(e) => {
        const el = (e.target as Element).closest<HTMLElement>('[data-tip]')
        if (el && !el.contains(e.relatedTarget as Node | null)) hideTip()
      }}
      onFocus={(e) => {
        const el = (e.target as Element).closest<HTMLElement>('[data-tip]')
        if (el && rootRef.current?.dataset.kbd !== undefined) showTip(el)
      }}
      onBlur={hideTip}
      onScrollCapture={() => {
        if (coach) placeCoach()
        // A press can scroll its control into view just after: that scroll keeps the press's tip.
        if (performance.now() - pressedAt.current > 400) hideTip()
      }}
      onClick={(e) => {
        // A demo-only control says so when pressed, by mouse, touch or keyboard.
        const el = (e.target as Element).closest<HTMLElement>('[data-inert]')
        if (!el) return
        pressedAt.current = performance.now()
        showTip(el)
        setSaid(el.dataset.tip ?? '')
        tipTimer.current = setTimeout(hideTip, 2800)
      }}
    >
      {/* the title bar */}
      <div className="tb">
        <div className="tb-brand">
          <Image src="/builds/scribe/app-icon.png" alt="" width={18} height={18} />
          <span className="tb-name">Scribe</span>
        </div>
        <div className="tb-win">
          <button type="button" aria-label="Minimize" data-tip="Demo: on a real PC this minimizes the window" data-inert="">
            <LuMinus size={15} aria-hidden />
          </button>
          <button type="button" aria-label="Maximize" data-tip="Demo: on a real PC this maximizes the window" data-inert="">
            <LuSquare size={12} aria-hidden />
          </button>
          <button type="button" className="close" aria-label="Close" data-tip="Demo: on a real PC this hides Scribe in the tray, where its hotkeys still work" data-inert="">
            <LuX size={16} aria-hidden />
          </button>
        </div>
      </div>

      <div className="body">
        {/* the sidebar */}
        <nav id="sd-side" className="side scroll" aria-label="Scribe pages">
          <div className="search">
            <LuSearch size={14} aria-hidden />
            <input
              ref={searchRef}
              type="text"
              role="combobox"
              aria-expanded={searching && !!q}
              aria-controls="sd-hits"
              aria-autocomplete="list"
              aria-activedescendant={searching && hits.length ? `sd-hit-${hits[Math.min(hit, hits.length - 1)].id}` : undefined}
              aria-label="Search settings"
              placeholder="Search"
              value={query}
              onFocus={() => setSearching(true)}
              onBlur={() => setTimeout(() => setSearching(false), 120)}
              onChange={(e) => {
                setQuery(e.target.value)
                setHit(0)
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault()
                  if (hits.length) setHit((h) => (h + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length)
                }
                if (e.key === 'Enter' && hits.length) {
                  e.preventDefault()
                  choose(hits[Math.min(hit, hits.length - 1)].id)
                }
              }}
            />
            <kbd aria-hidden>Ctrl K</kbd>
            {searching && q && (
              <div className="hits" id="sd-hits" role="listbox" aria-label="Pages found">
                {hits.length === 0 && <p className="none">No page matches.</p>}
                {hits.map((p, i) => (
                  <button
                    key={p.id}
                    id={`sd-hit-${p.id}`}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={i === Math.min(hit, hits.length - 1)}
                    className="hit"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(p.id)}
                  >
                    <p.icon size={14} aria-hidden />
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="nav">
            {NAV.map((g) => (
              <div key={g.title} className="nav-group" role="group" aria-label={g.title}>
                <span className="nav-label" aria-hidden>
                  {g.title}
                </span>
                {g.pages.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="nav-item"
                    aria-current={s.page === p.id ? 'page' : undefined}
                    onClick={() => {
                      dispatch({ type: 'page', page: p.id })
                      mainRef.current?.scrollTo({ top: 0 })
                    }}
                  >
                    <p.icon size={15} aria-hidden />
                    {p.label}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </nav>

        {/* the page */}
        <div ref={mainRef} className="main scroll">
          <div className="topbar">
            {/* The app's own top heading; on this page, one level under the page's. */}
            <h1 ref={headingRef} tabIndex={-1} aria-level={2}>
              {info.label}
            </h1>
            <div className="topbar-actions">
              {d.phase === 'recording' ? (
                <>
                  <button type="button" className="btn stop" onClick={() => dispatch({ type: 'stop' })}>
                    <LuSquare size={13} aria-hidden />
                    Stop
                  </button>
                  <button type="button" className="btn ghost" onClick={() => dispatch({ type: 'discard' })}>
                    <LuEraser size={13} aria-hidden />
                    Discard
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn primary"
                  disabled={d.phase === 'transcribing'}
                  onClick={() => dispatch({ type: 'start' })}
                  {...{ 'aria-description': 'Plays a sample dictation: no microphone is used' }}
                  data-start=""
                >
                  <LuMic size={14} aria-hidden />
                  {d.phase === 'transcribing' ? 'Working...' : 'Start'}
                </button>
              )}
            </div>
          </div>
          <div className="view" key={s.page}>
            <View s={s} dispatch={dispatch} ui={ui} />
          </div>
        </div>
      </div>

      <Pill
        d={d}
        colors={s.pill}
        reduced={reduced}
        copied={copied}
        onStop={() => dispatch({ type: 'stop' })}
        onCopy={() => {
          ui.copy(d.text)
          setCopiedSeq(s.seq)
        }}
      />

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <p key={t.id} className={`toast ${t.tone}`}>
            {t.text}
          </p>
        ))}
      </div>

      {ask && (
        <div
          className="dialog-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeAsk()
          }}
        >
          <div
            className="dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="sd-ask-title"
            aria-describedby="sd-ask-body"
            onKeyDown={(e) => {
              // Tab stays in the dialog.
              if (e.key !== 'Tab') return
              const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')]
              const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
              e.preventDefault()
              buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus()
            }}
          >
            <h2 id="sd-ask-title">
              <span aria-hidden>
                <LuTriangleAlert size={14} />
              </span>
              {ask.title}
            </h2>
            <p id="sd-ask-body">{ask.body}</p>
            <div className="btn-row">
              <button type="button" className="btn ghost" autoFocus onClick={closeAsk}>
                Cancel
              </button>
              <button
                type="button"
                className="btn stop"
                onClick={() => {
                  ask.onYes()
                  closeAsk()
                }}
              >
                {ask.yes}
              </button>
            </div>
          </div>
        </div>
      )}

      {coach && (
        <div ref={coachEl} className="coach" role="status" data-coach={coach.id}>
          {COACH[coach.id].text}
        </div>
      )}

      {tipText && (
        <div ref={tipEl} className="tip" role="tooltip">
          {tipText}
        </div>
      )}
      <p className="sr" aria-live="polite">
        {said}
      </p>
      <p className="sr" aria-live="polite">
        {dictationSaid}
      </p>
    </div>
  )
}
