'use client'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { LuArrowUpRight, LuChevronDown, LuChevronLeft, LuChevronRight, LuLink, LuPin, LuRotateCcw } from 'react-icons/lu'
import { exampleHash, mixHash, parseHash, readValues, type Values } from '@/lib/kit/address'
import { loadNotes, saveNotes, VOTES, withNote, type Note, type Vote } from '@/lib/kit/notes'
import Controls from './Controls'
import NotesDialog from './NotesDialog'
import type { KitExample } from './types'
import { useHash } from './useHash'
import styles from './Library.module.css'

const MIX_KEY = 'n8builds.kit.mix.1'
const storage = () => (typeof window === 'undefined' ? null : window.localStorage)
const two = (n: number) => String(n).padStart(2, '0')
const NONE: Values = {}

type Pin = { id: string; values: Values }

/**
 * A library of the site's own components, delivered the way Manaburn's library is
 * (https://manaburn.mistystep.io/library/, MIT): one stage that stays in view with the
 * list of examples beside it, a few honest variations per example, Replay and Reset, an
 * address that holds the example and its variations, Keep / Refine / Drop notes kept in
 * this browser, and a mix that puts several pinned examples on one board. The look is
 * this site's own. The address logic and the notes are in lib/kit.
 */
export default function Library({ examples, slots, codeBase }: { examples: readonly KitExample[]; slots: Readonly<Record<string, ReactNode>>; codeBase: string }) {
  const [hash, go] = useHash()
  const route = useMemo(() => parseHash(hash, examples), [hash, examples])
  const mixing = route.view === 'mix'
  const current = route.view === 'example' ? examples.find((e) => e.id === route.id)! : null
  const values = route.view === 'example' ? route.values : NONE

  // Each example's last settings this visit, so coming back to it from the list keeps them.
  const [chosen, setChosen] = useState<Record<string, Values>>({})
  const [pins, setPins] = useState<Pin[]>([])
  const [notes, setNotes] = useState<ReadonlyMap<string, Note>>(new Map())
  const [persistent, setPersistent] = useState(true)
  const [run, setRun] = useState(0)
  const [browsing, setBrowsing] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const [toast, setToast] = useState({ text: '', n: 0 })
  const [loaded, setLoaded] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const browse = useRef<HTMLButtonElement>(null)
  const mount = useRef<HTMLElement>(null)
  useStickyStage(mount)

  // Notes and the mix live in this browser, so they are read once the page is in it.
  useEffect(() => {
    const loaded = loadNotes(storage, examples)
    let pinned: Pin[] = []
    try {
      const saved = parseHash(`#mix?${sessionStorage.getItem(MIX_KEY) ?? ''}`, examples)
      if (saved.view === 'mix') pinned = saved.items
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser storage exists only after hydration
    setNotes(loaded.notes)
    setPersistent(loaded.persistent)
    setPins(pinned)
    setLoaded(true)
  }, [examples])

  // A shared mix link becomes the mix.
  const routeMix = route.view === 'mix' ? route.items : null
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is the source of the mix it names
    if (routeMix) setPins(routeMix)
  }, [routeMix])
  useEffect(() => {
    try {
      sessionStorage.setItem(MIX_KEY, mixHash(pins, examples).replace(/^#mix\??/, ''))
    } catch {}
  }, [pins, examples])

  // The address written the one way it is written (defaults left out), so a link copied from it is clean.
  useEffect(() => {
    if (!hash) return
    const canonical = route.view === 'mix' ? mixHash(route.items, examples) : exampleHash(current!, values)
    if (canonical !== hash) go(canonical, { replace: true })
  }, [hash, route, current, values, examples, go])

  // A new example starts at its first run; the toast and the phone list close.
  const shownId = current?.id ?? 'mix'
  const [lastShown, setLastShown] = useState(shownId)
  if (lastShown !== shownId) {
    setLastShown(shownId)
    setRun(0)
  }

  const flash = useCallback((text: string) => setToast((t) => ({ text, n: t.n + 1 })), [])
  useEffect(() => {
    if (!toast.text) return
    const t = setTimeout(() => setToast((s) => ({ ...s, text: '' })), 2200)
    return () => clearTimeout(t)
  }, [toast])

  const set = useCallback(
    (key: string, value: string) => {
      if (!current) return
      const next = readValues(current.controls, new URLSearchParams({ ...values, [key]: value }))
      setChosen((c) => ({ ...c, [current.id]: next }))
      setPins((p) => p.map((pin) => (pin.id === current.id ? { ...pin, values: next } : pin)))
      go(exampleHash(current, next), { replace: true })
    },
    [current, values, go],
  )

  const open = useCallback(
    (example: KitExample, { fromList = false } = {}) => {
      setBrowsing(false)
      go(exampleHash(example, chosen[example.id] ?? {}))
      if (fromList) {
        window.scrollTo({ top: 0 })
        title.current?.focus({ preventScroll: true })
      }
    },
    [chosen, go],
  )

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text)
      flash(done)
    } catch {
      window.prompt('Copy this link', text)
    }
  }
  const pageUrl = () => `${window.location.origin}${window.location.pathname}`

  const note = current ? notes.get(current.id) : undefined
  const writeNote = (patch: Partial<Note>) => {
    if (!current) return
    const next = withNote(notes, current.id, { vote: note?.vote ?? '', body: note?.body ?? '', ...patch, values })
    setNotes(next)
    setPersistent(saveNotes(storage, next))
  }
  // A note keeps the settings it was written about, updated as they change while it is on screen.
  useEffect(() => {
    if (!current || !note) return
    if (exampleHash(current, note.values) === exampleHash(current, values)) return
    const next = withNote(notes, current.id, { ...note, values })
    // eslint-disable-next-line react-hooks/set-state-in-effect -- keeps the stored note in step with the address
    setNotes(next)
    setPersistent(saveNotes(storage, next))
  }, [current, note, notes, values])

  const pinned = current ? pins.some((p) => p.id === current.id) : false
  const togglePin = () => {
    if (!current) return
    setPins((p) => (pinned ? p.filter((x) => x.id !== current.id) : [...p, { id: current.id, values }]))
    flash(pinned ? `Removed ${current.name} from the mix` : `Added ${current.name} to the mix`)
  }
  const mixLink = mixHash(pins, examples)

  const index = current ? examples.indexOf(current) : -1
  const step = (by: number) => open(examples[(index + by + examples.length) % examples.length])

  const list = (
    <LibraryList
      examples={examples}
      current={mixing ? null : current}
      chosen={chosen}
      notes={notes}
      onOpen={(e) => open(e, { fromList: true })}
    />
  )

  // Mix and Notes: in the list's panel on a wide screen, in the bar above the example below that.
  const tools = (
    <>
      <a
        href={mixLink}
        aria-current={mixing ? 'page' : undefined}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
          e.preventDefault()
          setBrowsing(false)
          go(mixLink)
        }}
        className={`${plain} -ml-2 aria-[current=page]:text-cyan-200`}
      >
        Mix <Count n={pins.length} />
      </a>
      <button type="button" onClick={() => setNotesOpen(true)} className={plain}>
        Notes <Count n={notes.size} />
      </button>
    </>
  )

  return (
    <div className={styles.library} data-kit-ready={loaded || undefined}>
      <aside className={styles.shelf} aria-label="Library">
        <div className={styles.shelfInner}>
          <p className="text-sm font-bold text-slate-50">Component library</p>
          <p className="mt-1 text-xs leading-relaxed text-[#9cadc5]">The moving parts of this site, running. Open source and MIT-licensed.</p>
          {list}
          <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-white/8 pt-3">{tools}</div>
        </div>
      </aside>

      <div className={styles.workspace}>
        <div className={styles.bar} data-kit-bar="">
          <button
            ref={browse}
            type="button"
            aria-expanded={browsing}
            aria-controls="kit-browse"
            onClick={() => setBrowsing((b) => !b)}
            className={`${plain} -ml-2 font-semibold text-slate-200 underline decoration-white/25 underline-offset-4`}
          >
            Browse library
            <LuChevronDown aria-hidden="true" className={`size-4 transition-transform motion-reduce:transition-none ${browsing ? 'rotate-180' : ''}`} />
          </button>
          <div className={`${styles.barTools} ml-auto flex items-center gap-1`}>{tools}</div>
        </div>

        {browsing && (
          <div
            id="kit-browse"
            className={styles.browsePanel}
            onKeyDown={(e) => {
              if (e.key !== 'Escape') return
              setBrowsing(false)
              browse.current?.focus()
            }}
          >
            {list}
          </div>
        )}

        {current ? (
          <>
            <header className={`${styles.head} flex items-start justify-between gap-4`}>
              <div className={`${styles.headText} min-w-0`}>
                <p className={`${styles.folio} font-mono text-xs text-slate-500 tabular-nums`}>
                  {current.group} · {two(index + 1)} / {two(examples.length)}
                </p>
                <h1 ref={title} tabIndex={-1} className={`${styles.name} mt-1 text-3xl font-extrabold tracking-tight text-slate-50 focus:outline-none sm:text-4xl`}>
                  {current.name}
                </h1>
              </div>
              <div className={`${styles.headTools} flex shrink-0 items-center gap-1 pt-4`}>
                <button type="button" onClick={() => step(-1)} className={round}>
                  <LuChevronLeft aria-hidden="true" className="size-5" />
                  <span className="sr-only">Previous example</span>
                </button>
                <button type="button" onClick={() => step(1)} className={round}>
                  <LuChevronRight aria-hidden="true" className="size-5" />
                  <span className="sr-only">Next example</span>
                </button>
              </div>
            </header>
            <p className={`${styles.what} mt-2 max-w-prose text-sm leading-relaxed text-pretty text-[#9cadc5] sm:text-base`}>{current.what}</p>

            <div className={`${styles.bench} ${current.wide ? styles.wide : ''}`}>
              <section ref={mount} className={styles.mount} aria-label={`${current.name}, running`} data-kit-stage={current.id}>
                <div className={`${styles.stage} ${current.flush ? styles.flush : ''}`}>
                  <current.Stage key={current.id} values={values} run={run} set={set} slots={slots} />
                </div>
                <div className={styles.foot}>
                  <a
                    href={`${codeBase}${current.code(values)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={current.code(values)}
                    className={`${plain} mr-auto -ml-2`}
                  >
                    Code
                    <LuArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
                    <span className="sr-only"> on GitHub (opens in a new tab)</span>
                  </a>
                  <button
                    type="button"
                    title="Copy link"
                    onClick={() => copy(`${pageUrl()}${exampleHash(current, values)}`, 'Link copied')}
                    className={`${plain} ${styles.copy}`}
                  >
                    <LuLink aria-hidden="true" className="size-4 shrink-0" />
                    <span className={styles.long}>Copy link</span>
                  </button>
                  <button type="button" onClick={togglePin} data-pinned={pinned || undefined} className={`${plain} data-pinned:text-cyan-200`}>
                    <LuPin aria-hidden="true" className="size-4 shrink-0" />
                    {pinned ? (
                      <span>
                        Remove<span className={styles.long}> from mix</span>
                      </span>
                    ) : (
                      'Add to mix'
                    )}
                  </button>
                  <button type="button" onClick={() => setRun((r) => r + 1)} className={`${plain} -mr-2 text-slate-200`}>
                    <LuRotateCcw aria-hidden="true" className="size-4" />
                    Replay
                  </button>
                </div>
              </section>

              <div className={styles.side}>
                {current.controls.length > 0 && (
                  <section aria-labelledby="kit-variations">
                    <div className="flex items-center justify-between border-b border-white/8 pb-1">
                      <h2 id="kit-variations" className="text-base font-bold text-slate-50">
                        Variations
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setChosen((c) => ({ ...c, [current.id]: {} }))
                          go(exampleHash(current), { replace: true })
                          setRun((r) => r + 1)
                        }}
                        className={`${plain} -mr-2`}
                      >
                        Reset
                      </button>
                    </div>
                    <Controls controls={current.controls} values={values} onChange={set} />
                  </section>
                )}

                <section aria-labelledby="kit-take" className="mt-6" data-kit-take="">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id="kit-take" className="text-base font-bold text-slate-50">
                      Your take
                    </h2>
                    <div role="group" aria-label="Your take on it" className="flex gap-1.5">
                      {VOTES.map((v: Vote) => (
                        <button
                          key={v}
                          type="button"
                          aria-pressed={note?.vote === v}
                          onClick={() => writeNote({ vote: note?.vote === v ? '' : v })}
                          className="min-h-11 rounded-full border border-white/12 bg-white/4 px-3.5 text-sm font-semibold text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 aria-pressed:border-cyan-300/60 aria-pressed:bg-cyan-400/10 aria-pressed:text-cyan-100"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    key={`${current.id}${loaded ? '' : '-loading'}`}
                    defaultValue={note?.body ?? ''}
                    onChange={(e) => writeNote({ body: e.currentTarget.value })}
                    maxLength={4000}
                    rows={3}
                    aria-label={`Your note on ${current.name}`}
                    placeholder="What works? What would you change?"
                    className="mt-3 block w-full resize-y rounded-xl border border-white/12 bg-white/[0.03] p-3 text-base text-slate-200 placeholder:text-slate-500 focus-visible:border-cyan-300/50 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:text-sm"
                  />
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
                    <span className="text-xs text-slate-500">{persistent ? 'Saved in this browser only' : 'Kept in this tab only. Copy your notes before you leave.'}</span>
                    <button type="button" onClick={() => setNotesOpen(true)} className={`${plain} -mr-2`}>
                      All notes
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </>
        ) : (
          <MixBoard
            pins={pins}
            examples={examples}
            slots={slots}
            title={title}
            onCopy={() => copy(`${pageUrl()}${mixLink}`, 'Link copied')}
            onChange={(next) => {
              setPins(next)
              go(mixHash(next, examples), { replace: true })
            }}
            onOpen={(hash) => go(hash)}
          />
        )}
      </div>

      <NotesDialog
        open={notesOpen}
        onClose={() => setNotesOpen(false)}
        notes={notes}
        catalog={examples}
        persistent={persistent}
        onOpenExample={(h) => {
          setNotesOpen(false)
          go(h)
        }}
        onCopied={flash}
      />
      <p role="status" className={styles.toast} data-shown={toast.text ? '' : undefined}>
        {toast.text}
      </p>
    </div>
  )
}

/**
 * Keeps the stage in view while the variations under it scroll, when it is short enough to:
 * at most about half the window when they share one column, the whole window when they sit
 * side by side. A taller stage (a flow diagram on a phone) scrolls with the page instead.
 */
function useStickyStage(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    let el: HTMLElement | null = null
    let sizes: ResizeObserver | null = null
    const check = () => {
      if (!el?.isConnected) return
      const bench = el.parentElement!
      const room = window.innerHeight - 84
      const alone = el.offsetWidth > bench.clientWidth * 0.8
      el.toggleAttribute('data-sticky', el.offsetHeight <= (alone ? room * 0.55 : room))
    }
    // The stage element changes as examples and the mix come and go, so look for it on each frame it may have.
    const attach = () => {
      if (ref.current === el) return check()
      sizes?.disconnect()
      el = ref.current
      if (!el) return
      sizes = new ResizeObserver(check)
      sizes.observe(el)
      check()
    }
    const watch = new MutationObserver(attach)
    watch.observe(document.querySelector('main') ?? document.body, { childList: true, subtree: true })
    window.addEventListener('resize', check)
    attach()
    return () => {
      watch.disconnect()
      sizes?.disconnect()
      window.removeEventListener('resize', check)
    }
  }, [ref])
}

const plain =
  'inline-flex min-h-11 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300'
const round =
  'inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/12 text-slate-300 transition-colors hover:border-cyan-300/40 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300'

function Count({ n }: { n: number }) {
  return <span className="min-w-6 rounded-full bg-white/6 px-1.5 py-0.5 text-center font-mono text-xs text-slate-300 tabular-nums">{n}</span>
}

function LibraryList({
  examples,
  current,
  chosen,
  notes,
  onOpen,
}: {
  examples: readonly KitExample[]
  current: KitExample | null
  chosen: Record<string, Values>
  notes: ReadonlyMap<string, Note>
  onOpen: (e: KitExample) => void
}) {
  const groups = ['Components', 'Motion'] as const
  return (
    <nav aria-label="Examples" className={styles.list}>
      {groups.map((group) => (
        <div key={group} className={styles.group}>
          <h2 className="px-2 pt-4 pb-1 font-mono text-[0.7rem] font-semibold tracking-[0.12em] text-slate-500 uppercase">{group}</h2>
          <ul className={styles.entries}>
            {examples
              .filter((e) => e.group === group)
              .map((e) => (
                <li key={e.id}>
                  <a
                    href={exampleHash(e, chosen[e.id] ?? {})}
                    aria-current={current?.id === e.id ? 'page' : undefined}
                    onClick={(ev) => {
                      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return
                      ev.preventDefault()
                      onOpen(e)
                    }}
                    className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-[0.95rem] text-slate-300 transition-colors hover:bg-white/4 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-300 aria-[current=page]:bg-cyan-400/10 aria-[current=page]:font-semibold aria-[current=page]:text-cyan-100"
                  >
                    <span className="min-w-0 truncate">{e.name}</span>
                    {notes.has(e.id) && (
                      <span className="ml-auto shrink-0 text-xs font-semibold text-cyan-300/80" title="You have a note on this">
                        {notes.get(e.id)!.vote || 'Note'}
                      </span>
                    )}
                  </a>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function MixBoard({
  pins,
  examples,
  slots,
  title,
  onCopy,
  onChange,
  onOpen,
}: {
  pins: Pin[]
  examples: readonly KitExample[]
  slots: Readonly<Record<string, ReactNode>>
  title: React.RefObject<HTMLHeadingElement | null>
  onCopy: () => void
  onChange: (pins: Pin[]) => void
  onOpen: (hash: string) => void
}) {
  const [run, setRun] = useState(0)
  return (
    <>
      <header className={`${styles.head} flex items-start justify-between gap-4`}>
        <div className={`${styles.headText} min-w-0`}>
          <p className={`${styles.folio} font-mono text-xs text-slate-500 tabular-nums`}>
            {pins.length} {pins.length === 1 ? 'example' : 'examples'}
          </p>
          <h1 ref={title} tabIndex={-1} className={`${styles.name} mt-1 text-3xl font-extrabold tracking-tight text-slate-50 focus:outline-none sm:text-4xl`}>
            Your mix
          </h1>
        </div>
        {pins.length > 0 && (
          <div className={`${styles.headTools} flex shrink-0 items-center gap-1 pt-4`}>
            <button type="button" onClick={onCopy} className={plain}>
              <LuLink aria-hidden="true" className="size-4" />
              Copy link
            </button>
            <button type="button" onClick={() => setRun((r) => r + 1)} className={`${plain} -mr-2 text-slate-200`}>
              <LuRotateCcw aria-hidden="true" className="size-4" />
              Replay
            </button>
          </div>
        )}
      </header>
      <p className={`${styles.what} mt-2 max-w-prose text-sm leading-relaxed text-pretty text-[#9cadc5] sm:text-base`}>
        {pins.length
          ? 'Each example as you pinned it, together. Pick a name to change its variations.'
          : 'Nothing pinned yet. Open an example and press Add to mix to try it here beside others.'}
      </p>
      <ul className={styles.board}>
        {pins.flatMap((pin) => {
          const example = examples.find((e) => e.id === pin.id)
          if (!example) return []
          const hash = exampleHash(example, pin.values)
          return (
            <li key={pin.id} className={styles.mount} data-kit-stage={pin.id}>
              <div className={`${styles.stage} ${example.flush ? styles.flush : ''}`}>
                <example.Stage
                  values={pin.values}
                  run={run}
                  slots={slots}
                  set={(key, value) =>
                    onChange(pins.map((p) => (p.id === pin.id ? { ...p, values: readValues(example.controls, new URLSearchParams({ ...p.values, [key]: value })) } : p)))
                  }
                />
              </div>
              <div className={styles.foot}>
                <a
                  href={hash}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                    e.preventDefault()
                    onOpen(hash)
                  }}
                  className={`${plain} mr-auto -ml-2 text-slate-100 underline decoration-white/25 underline-offset-4`}
                >
                  {example.name}
                </a>
                <button type="button" onClick={() => onChange(pins.filter((p) => p.id !== pin.id))} className={`${plain} -mr-2`}>
                  Remove<span className="sr-only"> {example.name} from the mix</span>
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
