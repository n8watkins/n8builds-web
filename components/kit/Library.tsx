'use client'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import Image from 'next/image'
import Link from 'next/link'
import { LuChevronLeft, LuChevronRight, LuList } from 'react-icons/lu'
import { exampleHash, mixHash, parseHash, readValues, SIDES, type Side, type Values } from '@/lib/kit/address'
import { loadNotes, saveNotes, withNote, type Note } from '@/lib/kit/notes'
import MixBoard, { type Pin } from './MixBoard'
import NotesDialog from './NotesDialog'
import type { KitExample } from './types'
import { Count, inPage, plain } from './ui'
import { useHash } from './useHash'
import Workbench from './Workbench'
import styles from './Library.module.css'

const MIX_KEY = 'n8builds.kit.mix.1'
const storage = () => (typeof window === 'undefined' ? null : window.localStorage)
const NONE: Values = {}

/**
 * A library of the site's own components as a full-screen tool, delivered the way Manaburn's
 * library is (https://manaburn.mistystep.io/library/, MIT): two sides, Components and Motion, one
 * stage that stays in view with the side's examples beside it, a few honest variations per example,
 * Replay and Reset, an address that holds the example and its variations, Keep / Refine / Drop notes
 * kept in this browser, and a mix that puts several pinned examples on one board. The look is this
 * site's own. The address logic and the notes are in lib/kit; the layout is in Library.module.css.
 */
export default function Library({
  name,
  home,
  examples,
  slots,
  codeBase,
}: {
  /** The kit's name, which links to its cover at `home`. */
  name: string
  home: string
  examples: readonly KitExample[]
  slots: Readonly<Record<string, ReactNode>>
  codeBase: string
}) {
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
  const main = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)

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

  // A new example starts at its first run, and becomes its side's last one.
  const shownId = current?.id ?? 'mix'
  const [lastShown, setLastShown] = useState(shownId)
  const [last, setLast] = useState<Partial<Record<Side, string>>>({})
  const [lastSide, setLastSide] = useState<Side>(current?.group ?? SIDES[0])
  if (lastShown !== shownId) {
    setLastShown(shownId)
    setRun(0)
    if (current) {
      setLast({ ...last, [current.group]: current.id })
      setLastSide(current.group)
    }
  }
  // The mix belongs to neither side; its list stays on the one it was opened from.
  const side = current?.group ?? lastSide
  const shelf = useMemo(() => examples.filter((e) => e.group === side), [examples, side])

  // It also starts at the top of its settings.
  useEffect(() => {
    main.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [shownId])

  const flash = useCallback((text: string) => setToast((t) => ({ text, n: t.n + 1 })), [])
  useEffect(() => {
    if (!toast.text) return
    const t = setTimeout(() => setToast((s) => ({ ...s, text: '' })), 2200)
    return () => clearTimeout(t)
  }, [toast])

  // The phone's list: the keyboard starts on the example that is open, and a window made wide enough for the shelf closes it.
  useEffect(() => {
    if (!browsing) return
    const links = panel.current
    ;(links?.querySelector<HTMLElement>('[aria-current]') ?? links?.querySelector('a'))?.focus()
    const wide = matchMedia('(min-width: 1024px)')
    const close = () => setBrowsing(false)
    wide.addEventListener('change', close)
    return () => wide.removeEventListener('change', close)
  }, [browsing, side])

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

  const hashOf = (example: KitExample) => exampleHash(example, chosen[example.id] ?? NONE)
  /** From the list, the focus goes on to the example's name, which is inert until the list has closed. */
  const openFromList = (example: KitExample) => {
    flushSync(() => {
      setBrowsing(false)
      go(hashOf(example))
    })
    title.current?.focus({ preventScroll: true })
  }
  const step = (by: number) => {
    setBrowsing(false)
    go(hashOf(shelf[(shelf.indexOf(current!) + by + shelf.length) % shelf.length]))
  }
  /** Where a side opens: the example last looked at there, else its first. */
  const door = (s: Side) => (current?.group === s ? current : (examples.find((e) => e.id === last[s]) ?? examples.find((e) => e.group === s)!))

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

  const list = (
    <nav aria-label="Examples">
      <ul className={styles.entries}>
        {shelf.map((e) => (
          <li key={e.id}>
            <a
              href={hashOf(e)}
              aria-current={current?.id === e.id ? 'page' : undefined}
              onClick={inPage(() => openFromList(e))}
              className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-[0.95rem] text-slate-300 transition-colors hover:bg-white/4 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-300 aria-[current=page]:bg-cyan-400/10 aria-[current=page]:font-semibold aria-[current=page]:text-cyan-100"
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
    </nav>
  )

  // Moving about: in the header, or in the bar under the thumb on an upright phone. Only one of the two shows.
  const tools = (
    <>
      <div className={styles.finder}>
        <button
          type="button"
          aria-expanded={browsing}
          aria-controls="kit-browse"
          onClick={(e) => {
            opener.current = e.currentTarget
            setBrowsing((b) => !b)
          }}
          className={`${plain} ${styles.browse} text-slate-200 aria-expanded:text-cyan-200`}
        >
          <LuList aria-hidden="true" className="size-4 shrink-0" />
          Browse
        </button>
        {current && (
          <>
            <button type="button" title="Previous example" onClick={() => step(-1)} className={`${plain} w-11 justify-center`}>
              <LuChevronLeft aria-hidden="true" className="size-5 shrink-0" />
              <span className="sr-only">Previous example</span>
            </button>
            <button type="button" title="Next example" onClick={() => step(1)} className={`${plain} w-11 justify-center`}>
              <LuChevronRight aria-hidden="true" className="size-5 shrink-0" />
              <span className="sr-only">Next example</span>
            </button>
          </>
        )}
      </div>
      <div className="ml-auto flex items-center">
        <a
          href={mixLink}
          aria-current={mixing ? 'page' : undefined}
          onClick={inPage(() => {
            setBrowsing(false)
            go(mixLink)
          })}
          className={`${plain} aria-[current=page]:text-cyan-200`}
        >
          Mix <Count n={pins.length} />
        </a>
        <button type="button" onClick={() => setNotesOpen(true)} className={plain}>
          Notes <Count n={notes.size} />
        </button>
      </div>
    </>
  )

  return (
    <div className={styles.library} data-kit-ready={loaded || undefined}>
      <header className={styles.header} data-kit-header="">
        <Link href={home} className={`${plain} ${styles.brand} text-slate-50 hover:text-slate-50`}>
          <Image src="/brand/n8-mark.png" alt="" width={1086} height={826} sizes="32px" loading="eager" className="h-5 w-auto shrink-0" />
          <span className={styles.brandName}>{name}</span>
        </Link>
        <nav aria-label="Library" className={styles.sides}>
          {SIDES.map((s) => {
            const example = door(s)
            return (
              <a key={s} href={hashOf(example)} aria-current={current?.group === s ? 'true' : undefined} onClick={inPage(() => go(hashOf(example)))} className={styles.sideLink}>
                <span>{s}</span>
              </a>
            )
          })}
        </nav>
        <div className={styles.headTools}>{tools}</div>
      </header>

      <div className={styles.bar} data-kit-bar="">
        {tools}
      </div>

      <aside className={styles.shelf} aria-label={side}>
        {list}
      </aside>
      {browsing && (
        <div className={styles.browseLayer} onClick={() => setBrowsing(false)}>
          <div
            ref={panel}
            id="kit-browse"
            className={styles.browsePanel}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key !== 'Escape') return
              setBrowsing(false)
              opener.current?.focus()
            }}
          >
            {list}
          </div>
        </div>
      )}

      <main ref={main} id="main-content" tabIndex={-1} inert={browsing} className={styles.main}>
        {current ? (
          <Workbench
            example={current}
            values={values}
            run={run}
            slots={slots}
            codeBase={codeBase}
            title={title}
            pinned={pinned}
            note={note}
            loaded={loaded}
            persistent={persistent}
            onSet={set}
            onReset={() => {
              setChosen((c) => ({ ...c, [current.id]: NONE }))
              go(exampleHash(current), { replace: true })
              setRun((r) => r + 1)
            }}
            onReplay={() => setRun((r) => r + 1)}
            onCopy={() => copy(`${pageUrl()}${exampleHash(current, values)}`, 'Link copied')}
            onPin={togglePin}
            onNote={writeNote}
            onAllNotes={() => setNotesOpen(true)}
          />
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
      </main>

      <NotesDialog
        open={notesOpen}
        onClose={() => setNotesOpen(false)}
        notes={notes}
        catalog={examples}
        persistent={persistent}
        onOpenExample={(h) => {
          setNotesOpen(false)
          setBrowsing(false)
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
