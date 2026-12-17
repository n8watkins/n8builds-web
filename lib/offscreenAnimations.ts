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
    for (const a of loops(el)) {
      if (a.playState !== 'running') continue
      a.pause()
      paused.add(a)
    }
  }
  const resume = (el: Element) => {
    for (const a of loops(el)) {
      if (!paused.delete(a)) continue
      if (isPartIcon(a)) a.startTime = 0
      else a.play()
    }
  }

  const observer = new IntersectionObserver(
    (entries) => {
      // The last entry per target is its current state (lib/intersection.ts).
      const latest = new Map<Element, boolean>()
      for (const entry of entries) latest.set(entry.target, entry.isIntersecting)
      for (const [frame, isVisible] of latest) {
        visible.set(frame, isVisible)
        for (const el of members.get(frame) ?? []) {
          if (!isVisible || leaving) hold(el)
          else resume(el)
        }
      }
    },
    { rootMargin: '25% 0px' }
  )

  const watch = (el: Element) => {
    const frame = el.parentElement ?? el
    if (watched.has(el)) {
      // A new loop on an element already known to be off screen, or while leaving.
      if (visible.get(frame) === false || leaving) hold(el)
      return
    }
    watched.add(el)
    const group = members.get(frame)
    if (group) {
      group.add(el)
      if (visible.get(frame) === false || leaving) hold(el)
      return
    }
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
    for (const el of watched) hold(el)
    leaving = setTimeout(() => {
      leaving = undefined
      for (const el of watched) if (visible.get(el.parentElement ?? el)) resume(el)
    }, LEAVE_GRACE_MS)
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

function isLoop(a: Animation): boolean {
  return a.effect?.getTiming().iterations === Infinity
}

function isPartIcon(a: Animation): boolean {
  return typeof CSSAnimation !== 'undefined' && a instanceof CSSAnimation && a.animationName.startsWith('part-')
}
