/**
 * Plays an animated picture only while it is on screen, and always from its first frame.
 *
 * The server markup of a picture with a still version holds the still, so no-JS, reduced
 * motion and the first paint all show the finished picture. This watches the box around it:
 * when at least half of it is in view (and the reader has not asked for reduced motion) it
 * lays a freshly created <picture> with the animated source over the still, and removes it
 * again when the box leaves view. A new element each time makes the browser start the
 * animation again from the beginning (re-setting the same src on one element does not).
 * WebKit keeps one animation clock per image URL and ignores a `#fragment` (measured in
 * Playwright WebKit: a `#t2` overlay carried on where `#t1` stopped), so from the second
 * showing on the source carries a changing `?r=<n>` query. Sanity's CDN ignores unknown
 * parameters on a file (same bytes) and edge-caches the answer, so the cost is a small
 * refetch per showing. (Reading the file with fetch and showing a blob address is not
 * possible: the CDN refuses cross-origin reads from an origin it does not list.)
 * The first showing uses the plain address, the one fetched shortly before it is needed.
 *
 * The box carries `data-still-anim` (the animated source) and optionally
 * `data-still-anim-phone` (the animated phone version, used below 640px). The still
 * <img> is the box's first <img>. This file has no imports so a test can load it as is.
 */

const PHONE = '(max-width: 639px)'
const IN_VIEW = 0.5
const PRELOAD_MARGIN = '800px 0px'

export function watchStillImage(box: HTMLElement): () => void {
  const anim = box.dataset.stillAnim
  const animPhone = box.dataset.stillAnimPhone
  const still = box.querySelector('img')
  if (!anim || !still) return () => {}

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const phone = window.matchMedia(PHONE)
  const sourceNow = () => (phone.matches && animPhone ? animPhone : anim)

  let inView = false
  let overlay: HTMLElement | null = null
  let runs = 0
  let preloaded: HTMLImageElement | null = null

  const hide = () => {
    overlay?.remove()
    overlay = null
    still.style.visibility = ''
  }

  const show = () => {
    runs += 1
    const fresh = (url: string) => (runs === 1 ? url : `${url}${url.includes('?') ? '&' : '?'}r=${runs}`)
    const picture = document.createElement('picture')
    picture.dataset.stillOverlay = ''
    picture.style.cssText = 'position:absolute;inset:0;display:block'
    if (animPhone) {
      const source = document.createElement('source')
      source.media = PHONE
      source.srcset = fresh(animPhone)
      picture.append(source)
    }
    const img = document.createElement('img')
    img.alt = ''
    img.setAttribute('aria-hidden', 'true')
    img.decoding = 'async'
    img.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain'
    img.addEventListener('load', () => {
      // Only now is the animated picture painted, so the still stays until then (no flash).
      if (overlay === picture) still.style.visibility = 'hidden'
    })
    img.addEventListener('error', () => {
      if (overlay === picture) hide()
    })
    img.src = fresh(anim)
    picture.append(img)
    overlay = picture
    box.append(picture)
  }

  const sync = () => {
    const want = inView && !reduce.matches
    if (want && !overlay) show()
    else if (!want && overlay) hide()
  }

  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting) || preloaded) return
      preloaded = new Image()
      preloaded.src = sourceNow()
    },
    { rootMargin: PRELOAD_MARGIN },
  )

  const watcher = new IntersectionObserver(
    (entries) => {
      const e = entries[entries.length - 1]
      // A picture taller than the window can never be half visible, so half the window counts too.
      const root = e.rootBounds
      inView = e.intersectionRatio >= IN_VIEW || (!!root && e.intersectionRect.height >= root.height * IN_VIEW)
      sync()
    },
    { threshold: [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 1] },
  )

  near.observe(box)
  watcher.observe(box)
  reduce.addEventListener('change', sync)
  return () => {
    near.disconnect()
    watcher.disconnect()
    reduce.removeEventListener('change', sync)
    hide()
  }
}
