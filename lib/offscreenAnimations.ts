/**
 * Holds every looping CSS animation still while it is off screen, and plays it
 * again as it comes back (2026-12-17, the owner: "we should be able to switch
 * away from the homepage quickly").
 *
 * Why: the homepage has a few dozen looping animations (the AI kit's marquee,
 * the Lab's flask, the part icons, the hero's ring). Most of them are SVG
 * transforms, opacity and stroke changes, which Chrome animates on the main
 * thread, so while any one of them runs, every frame recomputes styles,
 * intersections and layers for the whole long page. On a 4x slower phone CPU
 * that kept the main thread about 85% busy on a page nobody was touching, and
 * a tap on a link waited its turn behind those frames.
 *
 * How: one IntersectionObserver watches each animated element's parent; off screen
 * (with a quarter-screen margin) its infinite animations are paused through the
 * Web Animations API, so no stylesheet or attribute changes and nothing is
 * restyled. Animations that start later (a part icon once seen, a carousel
 * slide) are picked up from `animationstart`. Finite animations (reveals,
 * one-shot effects) are left alone: they end by themselves.
 *
 * Once a script has called play() or pause() on a CSS animation, the browser ignores its
 * `animation-play-state` for good. The marquee pauses its tracks with that property while a
 * visitor holds a row, so after one trip off screen its rows ran on under the pointer. Elements
 * marked `data-hold="css"` are therefore held with the same property, inline.
 *
 * The part icons' loops (`part-*`) keep their shared beat (components/ui/PartIconClock.tsx):
 * resumed, they are put back on the document's clock instead of carrying on
 * from where they stopped.
 *
 * Leaving: a tap on a link to another page holds every loop, on screen too,
 * while the next page loads (even one SVG loop in view, the build log's
 * scroll icon, kept a throttled phone's main thread about 60% busy). If the
 * page is still here LEAVE_GRACE_MS later (a failed or cancelled navigation),
 * the ones in view play again.
 *
 * Returns a function that stops watching and plays everything it paused.
 */
export const LEAVE_GRACE_MS = 10_000

export function pauseOffscreenAnimations(root: Document = document): () => void {
  if (typeof IntersectionObserver === 'undefined' || typeof root.getAnimations !== 'function') return () => {}

  // Visibility is judged on each animated element's parent, its frame: an element that
  // moves (a marquee track sliding a full width to the left) leaves its own overflow-hidden
  // box on every loop, and would be held there, out of sight, for good.
  const visible = new WeakMap<Element, boolean>()
  const members = new Map<Element, Set<Element>>()
  const watched = new Set<Element>()
  const paused = new Set<Animation>()
  let leaving: ReturnType<typeof setTimeout> | undefined

  const loops = (el: Element) =>
    el.getAnimations({ subtree: true }).filter((a) => (a.effect as KeyframeEffect | null)?.target === el && isLoop(a))

  const hold = (el: Element) => {
    if (heldByCss(el)) {
      el.style.animationPlayState = 'paused'
      return
    }
    for (const a of loops(el)) {
      if (a.playState !== 'running') continue
      a.pause()
      paused.add(a)
    }
  }
  const resume = (el: Element) => {
    if (heldByCss(el)) {
      el.style.animationPlayState = ''
      return
    }
    for (const a of loops(el)) {
      if (!paused.delete(a)) continue
      if (isPartIcon(a)) a.startTime = 0
      else a.play()
    }
  }

  /**
   * Loops of one name in one frame share a clock: a marquee's copies, or a flask's
   * bubbles, started together (their delays live in the keyframe timing). Held and
   * resumed one by one, a copy that joined later (the marquee's after hydration) or was
   * held a moment after the others would run out of step and slide over its twins.
   * So after each hold or resume, every one takes the first one's time.
   */
  const align = (frame: Element) => {
    const lead = new Map<string, Animation>()
    for (const el of members.get(frame) ?? []) {
      for (const a of loops(el)) {
        const name = typeof CSSAnimation !== 'undefined' && a instanceof CSSAnimation ? a.animationName : ''
        if (!name) continue
        const first = lead.get(name)
        if (!first) {
          lead.set(name, a)
          continue
        }
        if (first.playState === 'paused' && a.playState === 'paused') a.currentTime = first.currentTime
        else if (first.playState === 'running' && a.playState === 'running' && first.startTime !== null)
          a.startTime = first.startTime
      }
    }
  }
  const settle = (frame: Element) => {
    const changed: Animation[] = []
    for (const el of members.get(frame) ?? []) {
      if (visible.get(frame) === false || leaving) hold(el)
      else resume(el)
      for (const a of loops(el)) if (a.pending) changed.push(a)
    }
    align(frame)
    // A pause or play takes effect on the next frame: until then a held loop's
    // clock still runs (Firefox and WebKit report it moving on, and its hold
    // time is only fixed then) and a resumed one has no start time. So line
    // them up again once every one has settled, or copies held to the first
    // one's time a frame early end up a slow frame apart.
    // (A loop cancelled meanwhile, its element gone, rejects its promise and is skipped.)
    if (changed.length) void Promise.allSettled(changed.map((a) => a.ready)).then(() => align(frame))
  }

  const observer = new IntersectionObserver(
    (entries) => {
      // The last entry per target is its current state (lib/intersection.ts).
      const latest = new Map<Element, boolean>()
      for (const entry of entries) latest.set(entry.target, entry.isIntersecting)
      for (const [frame, isVisible] of latest) {
        visible.set(frame, isVisible)
        settle(frame)
      }
    },
    { rootMargin: '25% 0px' }
  )

  const watch = (el: Element) => {
    const frame = el.parentElement ?? el
    const group = members.get(frame)
    if (group) {
      watched.add(el)
      group.add(el)
      // A new loop in a frame already known to be off screen, or while leaving.
      if (visible.get(frame) === false || leaving) settle(frame)
      return
    }
    watched.add(el)
    members.set(frame, new Set([el]))
    observer.observe(frame)
  }

  for (const a of root.getAnimations()) {
    const target = (a.effect as KeyframeEffect | null)?.target
    if (target && isLoop(a)) watch(target)
  }
  const onStart = (event: Event) => {
    if (event.target instanceof Element) watch(event.target)
  }
  root.addEventListener('animationstart', onStart, true)

  const onClick = (event: MouseEvent) => {
    if (!leavesPage(event)) return
    clearTimeout(leaving)
    leaving = setTimeout(() => {
      leaving = undefined
      for (const frame of members.keys()) settle(frame)
    }, LEAVE_GRACE_MS)
    for (const frame of members.keys()) settle(frame)
  }
  root.addEventListener('click', onClick)

  return () => {
    clearTimeout(leaving)
    root.removeEventListener('animationstart', onStart, true)
    root.removeEventListener('click', onClick)
    observer.disconnect()
    for (const a of paused) {
      if (isPartIcon(a)) a.startTime = 0
      else a.play()
    }
    paused.clear()
    for (const el of watched) if (heldByCss(el)) el.style.animationPlayState = ''
    watched.clear()
    members.clear()
  }
}

/** A plain click on a same-site link to another page (not a #part of this one, a new tab or a download). */
export function leavesPage(event: MouseEvent): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (!(link instanceof HTMLAnchorElement) || link.hasAttribute('download')) return false
  if (link.target && link.target !== '_self') return false
  const to = new URL(link.href, location.href)
  return to.origin === location.origin && to.pathname !== location.pathname
}

/** An element whose own component pauses it with `animation-play-state` (the marquee's tracks). */
function heldByCss(el: Element): el is HTMLElement {
  return typeof HTMLElement !== 'undefined' && el instanceof HTMLElement && el.dataset.hold === 'css'
}

function isLoop(a: Animation): boolean {
  return a.effect?.getTiming().iterations === Infinity
}

function isPartIcon(a: Animation): boolean {
  return typeof CSSAnimation !== 'undefined' && a instanceof CSSAnimation && a.animationName.startsWith('part-')
}
