'use client'
import { createContext, useContext, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { FaWindows } from 'react-icons/fa6'
import { FiArrowRight, FiDownload, FiFileText, FiPause, FiPlay } from 'react-icons/fi'
import { ClipSlot, ClipTurns, ProjectTour, useClipTurns, type ProjectTourVideo } from '@/components/sections/FeaturedProjectIslands'
import Link from '@/components/ui/IntentLink'
import { useHydrated } from '@/hooks/useHydrated'
import { usePageVisible } from '@/hooks/usePageVisible'
import { usePlatform } from '@/hooks/usePlatform'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import type { PlatformDownload } from '@/lib/downloads'

/**
 * The desktop apps' videos taking turns (AppTurns). The loading and playing is
 * ProjectTour's, in a ClipTurns group, both as the live page has them; this
 * file only decides whose turn it is.
 *
 * The group has two slots per app: the even one is the app's turn, the odd one
 * the beat after it, when nobody plays. A clip that ends moves the group on by
 * one, so to its own beat, and the round below starts the next app from there.
 */
const APPS = 3
/** How long a clip that has ended rests on its still before the next one starts. */
const BEAT_MS = 1200
/** How long a pointer stays on an app, or a scrolled-to app in the middle, before it takes the turn. */
const INTENT_MS = 150
/** How long a clip may stand still while it should play (a slow connection) before the round moves on. */
const STALL_MS = 8000
const CHECK_MS = 500
/** From here the apps sit side by side (Tailwind's `sm`); under it they stack and the middle one has the turn. */
const SIDE_BY_SIDE = '(min-width: 640px)'

const isStacked = () => !window.matchMedia(SIDE_BY_SIDE).matches
/** Whether any pointer on this device can hover: a phone's emulated mouse never takes a turn. */
const canHover = () => window.matchMedia('(any-hover: hover)').matches

interface Round {
  /** The app that has the turn, or null while nothing is to be dimmed (paused, reduced motion, before hydration). */
  lit: number | null
  /** Whether the videos can play at all, so whether they are buttons. */
  live: boolean
  point: (app: number) => void
  leave: () => void
  focus: (app: number) => void
  press: (app: number) => void
}
const RoundContext = createContext<Round | null>(null)

export function AppTurnsRound({ children }: { children: ReactNode }) {
  return (
    <ClipTurns count={APPS * 2}>
      <RoundControl>{children}</RoundControl>
    </ClipTurns>
  )
}

function RoundControl({ children }: { children: ReactNode }) {
  const turns = useClipTurns()!
  const current = Math.floor(turns.active / 2)
  const beat = turns.active % 2 === 1
  const root = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  /** The apps on screen, by the same measure ProjectTour plays by. */
  const [seen, setSeen] = useState<number[]>([])
  /** Clips that would not load or play. The round passes them by until the visitor asks for one. */
  const failed = useRef(new Set<number>())
  /** On a phone: the app last found in the middle, so a tapped one keeps its turn until the page scrolls on. */
  const middle = useRef(-1)
  const pointing = useRef<ReturnType<typeof setTimeout>>(undefined)
  const hydrated = useHydrated()
  const reduced = usePrefersReducedMotion()
  const pageVisible = usePageVisible()
  const live = hydrated && !reduced
  const running = live && !paused
  const onScreen = running && pageVisible && seen.length > 0

  const video = (app: number) => root.current?.querySelector<HTMLVideoElement>(`[data-clip-slot="${app * 2}"] video`) ?? null
  const start = (app: number) => turns.pick(app * 2)
  const rest = (app: number) => turns.pick(app * 2 + 1)
  const nearest = () => {
    const off = Array.from({ length: APPS }, (_, app) => {
      const box = video(app)?.getBoundingClientRect()
      return box ? Math.abs(box.top + box.height / 2 - window.innerHeight / 2) : Infinity
    })
    return off.indexOf(Math.min(...off))
  }
  /** Who plays after this one: on a phone whichever is in the middle, else the next on screen that can. */
  const next = () => {
    if (isStacked()) {
      const app = nearest()
      return failed.current.has(app) ? null : app
    }
    for (let step = 1; step <= APPS; step++) {
      const app = (current + step) % APPS
      if (seen.includes(app) && !failed.current.has(app)) return app
    }
    return null
  }

  useEffect(() => {
    const videos = [...(root.current?.querySelectorAll('video') ?? [])]
    const showing = new Set<number>()
    const observer = new IntersectionObserver(
      (entries) => {
        // Oldest first, so the last word on each video stands.
        for (const entry of entries) {
          const app = videos.indexOf(entry.target as HTMLVideoElement)
          if (entry.isIntersecting) showing.add(app)
          else showing.delete(app)
        }
        setSeen([...showing])
      },
      { threshold: 0.2 },
    )
    for (const v of videos) observer.observe(v)
    return () => observer.disconnect()
  }, [])

  // After its beat, the next app.
  const moveOn = useEffectEvent(() => {
    // None of them will play (a data saver, a phone saving power): stop, and leave the play button.
    if (failed.current.size === APPS) return setPaused(true)
    const app = next()
    if (app !== null) start(app)
  })
  useEffect(() => {
    if (!onScreen || !beat) return
    const timer = setTimeout(moveOn, BEAT_MS)
    return () => clearTimeout(timer)
  }, [onScreen, beat, current, seen])

  // Scrolled past the app whose turn it is, with others still on screen: one of those takes over.
  const lost = onScreen && !beat && !seen.includes(current)
  const handOver = useEffectEvent(() => {
    const app = isStacked() ? null : next()
    if (app !== null) start(app)
  })
  useEffect(() => {
    if (!lost) return
    const timer = setTimeout(handOver, INTENT_MS)
    return () => clearTimeout(timer)
  }, [lost, seen])

  // On a phone the app in the middle of the screen has the turn.
  const settle = useEffectEvent((app: number) => {
    if (app === current) return
    if (failed.current.has(app)) rest(app)
    else start(app)
  })
  const findMiddle = useEffectEvent(() => (isStacked() ? nearest() : -1))
  useEffect(() => {
    if (!running) return
    let timer: ReturnType<typeof setTimeout> | undefined
    let frame = 0
    const look = () => {
      frame = 0
      const app = findMiddle()
      if (app === middle.current) return
      middle.current = app
      clearTimeout(timer)
      if (app !== -1) timer = setTimeout(() => settle(app), INTENT_MS)
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(look)
    }
    queue()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [running])

  // A clip that should be playing and isn't: no file, autoplay refused, or a connection too slow.
  const due = onScreen && !beat && seen.includes(current)
  const check = useEffectEvent(() => video(current))
  const giveUp = useEffectEvent((forGood: boolean) => {
    if (forGood) failed.current.add(current)
    rest(current)
  })
  useEffect(() => {
    if (!due) return
    let at = -1
    let still = 0
    let refused = 0
    const timer = setInterval(() => {
      const v = check()
      if (!v) return
      refused = v.error || v.networkState === HTMLMediaElement.NETWORK_NO_SOURCE || v.paused ? refused + 1 : 0
      still = v.currentTime === at ? still + CHECK_MS : 0
      at = v.currentTime
      if (refused >= 3) giveUp(true)
      else if (still >= STALL_MS) giveUp(false)
      // Loaded, playing by its own account, yet still: WebKit's GStreamer engine does this to a clip started
      // while another rests, and only pausing and playing it again frees it (seen 2026-12-22).
      else if (still && !v.paused && v.buffered.length && v.buffered.end(v.buffered.length - 1) > v.currentTime + 1) {
        v.pause()
        v.play().catch(() => {})
      }
    }, CHECK_MS)
    return () => clearInterval(timer)
  }, [due, current])

  // Paused: the clip holds the frame it is on. ProjectTour starts its clip again when it comes back
  // on screen, so any start is stopped at once until the visitor presses play.
  useEffect(() => {
    const el = root.current
    if (!paused || !el) return
    const hold = (e: Event) => (e.target as HTMLVideoElement).pause()
    for (const v of el.querySelectorAll('video')) v.pause()
    el.addEventListener('play', hold, true)
    return () => el.removeEventListener('play', hold, true)
  }, [paused])

  useEffect(() => () => clearTimeout(pointing.current), [])

  /** The visitor asked for this one: from here also a clip that failed gets another try. */
  const press = (app: number) => {
    clearTimeout(pointing.current)
    if (failed.current.delete(app)) video(app)?.load()
    if (isStacked()) middle.current = nearest()
    setPaused(false)
    if (turns.active !== app * 2) start(app)
    // Its turn already: paused on a frame, so on from there (ProjectTour stops it again if it is off screen).
    else if (video(app)?.paused) video(app)?.play().catch(() => {})
  }
  const round: Round = {
    lit: running ? current : null,
    live,
    point: (app) => {
      clearTimeout(pointing.current)
      if (!running || !canHover()) return
      pointing.current = setTimeout(() => {
        if (!failed.current.has(app)) start(app)
      }, INTENT_MS)
    },
    leave: () => clearTimeout(pointing.current),
    focus: (app) => {
      if (running && !failed.current.has(app)) start(app)
    },
    press,
  }

  return (
    <RoundContext.Provider value={round}>
      <div ref={root} className="relative" data-app-turns={paused ? 'paused' : beat ? 'beat' : 'playing'}>
        {live && (
          // On the line of the group's heading ("Desktop apps", BuiltToolsGrid), so it takes no room of its own.
          <button
            type="button"
            onClick={() => {
              if (!paused) return setPaused(true)
              for (const app of failed.current) video(app)?.load()
              failed.current.clear()
              press(isStacked() ? nearest() : current)
            }}
            data-app-turns-toggle
            className="absolute -top-[3.125rem] -right-2 inline-flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-slate-300 transition-colors hover:text-white focus-visible:focus-ring"
          >
            {paused ? <FiPlay aria-hidden="true" className="size-4 fill-current" /> : <FiPause aria-hidden="true" className="size-4" />}
            {paused ? 'Play videos' : 'Pause videos'}
          </button>
        )}
        {children}
      </div>
    </RoundContext.Provider>
  )
}

/** One app: pointing at it, or moving keyboard focus into it, gives it the turn. */
export function AppTurn({ app, className, labelledBy, slug, children }: { app: number; className: string; labelledBy: string; slug: string; children: ReactNode }) {
  const round = useContext(RoundContext)
  return (
    <article
      aria-labelledby={labelledBy}
      data-turn-app={slug}
      className={className}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') round?.point(app)
      }}
      onPointerLeave={round?.leave}
      onFocus={(e) => {
        // The keyboard's focus only: a click on a link focuses it too.
        if (e.target.matches(':focus-visible')) round?.focus(app)
      }}
    >
      {children}
    </article>
  )
}

/**
 * An app's video, and a button over the whole of it that gives it the turn.
 * ProjectTour's own pause button and progress bar are left out: one control
 * pauses the round, and the dimming says whose turn it is.
 */
export function AppTurnClip({
  app,
  slug,
  name,
  tour,
  aspect,
  frame,
  sizes,
}: {
  app: number
  slug: string
  name: string
  tour: ProjectTourVideo
  aspect: string
  frame: string
  sizes: string
}) {
  const round = useContext(RoundContext)
  const lit = round?.lit ?? null
  const resting = lit !== null && lit !== app
  return (
    <div data-app-clip={slug} data-resting={resting || undefined} className="@container relative w-full min-w-0 self-start">
      <ClipSlot
        slot={app * 2}
        className={`pointer-events-none transition-opacity duration-700 ease-in-out motion-reduce:transition-none [&_[data-clip-progress]]:hidden [&_button]:hidden ${resting ? 'opacity-70' : ''}`}
      >
        <ProjectTour title={name} tour={tour} className="w-full" frameClassName={frame} aspect={aspect} sizes={sizes} noun="clip" />
      </ClipSlot>
      {round?.live && (
        <button
          type="button"
          aria-label={`Play the ${name} clip`}
          aria-current={lit === app || undefined}
          onClick={() => round.press(app)}
          className="absolute inset-0 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
        />
      )}
    </div>
  )
}

const main =
  'inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-sm font-semibold transition-colors duration-200 focus-visible:focus-ring'
const quiet =
  'group/story inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-lg text-sm font-semibold text-slate-300 transition-colors hover:text-white focus-visible:focus-ring'

/**
 * One main button and one quiet link. The download leads; off Windows, Scribe's
 * story does, as on the live page (ScribeActions).
 */
export function AppTurnActions({
  slug,
  name,
  download,
  solid,
  className = '',
}: {
  slug: string
  name: string
  download: PlatformDownload
  /** The main button's color: the app's own. */
  solid: string
  className?: string
}) {
  const platform = usePlatform()
  const downloadLeads = slug !== 'scribe' || platform === 'windows'
  const note = `${slug}-turn-note`
  const windows = (
    <span>
      Download for <FaWindows className="mr-1 inline-block h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
      Windows
    </span>
  )
  const story = (
    <span>
      Full story<span className="sr-only"> of {name}</span>
    </span>
  )
  return (
    <div data-app-actions data-platform={platform} className={`flex flex-wrap items-center gap-x-4 gap-y-1 ${className}`}>
      {downloadLeads ? (
        <>
          <a key="download" href={download.href} aria-describedby={note} className={`${main} ${solid}`}>
            <FiDownload className="size-4 shrink-0" aria-hidden="true" />
            {windows}
          </a>
          <Link key="story" href={`/builds/${slug}`} className={quiet}>
            {story}
            <FiArrowRight className="size-4 shrink-0 max-xs:hidden transition-transform group-hover/story:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
          </Link>
        </>
      ) : (
        <>
          <Link key="story" href={`/builds/${slug}`} className={`${main} ${solid}`}>
            <FiFileText className="size-4 shrink-0" aria-hidden="true" />
            {story}
          </Link>
          <a key="download" href={download.href} aria-describedby={note} className={quiet}>
            {windows}
          </a>
        </>
      )}
      <p id={note} className="sr-only">
        {downloadLeads ? download.facts : `${name} is a desktop app for Windows.`}
      </p>
    </div>
  )
}
