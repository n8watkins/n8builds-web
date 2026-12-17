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
 * How: one IntersectionObserver watches each animated element; off screen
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
 * Returns a function that stops watching and plays everything it paused.
 */
export function pauseOffscreenAnimations(root: Document = document): () => void {
  if (typeof IntersectionObserver === 'undefined' || typeof root.getAnimations !== 'function') return () => {}

  const visible = new WeakMap<Element, boolean>()
  const watched = new Set<Element>()
  const paused = new Set<Animation>()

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
      for (const [el, isVisible] of latest) {
        visible.set(el, isVisible)
        if (isVisible) resume(el)
        else hold(el)
      }
    },
    { rootMargin: '25% 0px' }
  )

  const watch = (el: Element) => {
    if (watched.has(el)) {
      // A new loop on an element already known to be off screen.
      if (visible.get(el) === false) hold(el)
      return
    }
    watched.add(el)
    observer.observe(el)
  }

  for (const a of root.getAnimations()) {
    const target = (a.effect as KeyframeEffect | null)?.target
    if (target && isLoop(a)) watch(target)
  }
  const onStart = (event: Event) => {
    if (event.target instanceof Element) watch(event.target)
  }
  root.addEventListener('animationstart', onStart, true)

  return () => {
    root.removeEventListener('animationstart', onStart, true)
    observer.disconnect()
    for (const a of paused) {
      if (isPartIcon(a)) a.startTime = 0
      else a.play()
    }
    paused.clear()
    watched.clear()
  }
}

function isLoop(a: Animation): boolean {
  return a.effect?.getTiming().iterations === Infinity
}

function isPartIcon(a: Animation): boolean {
  return typeof CSSAnimation !== 'undefined' && a instanceof CSSAnimation && a.animationName.startsWith('part-')
}
