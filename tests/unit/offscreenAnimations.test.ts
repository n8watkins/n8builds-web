import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pauseOffscreenAnimations } from '@/lib/offscreenAnimations'

/**
 * lib/offscreenAnimations.ts: looping animations hold still off screen and play
 * again on screen; finite ones are left alone; the part icons rejoin the
 * document's clock instead of resuming where they stopped.
 */

class FakeElement {}
class FakeCSSAnimation {
  playState = 'running'
  startTime: number | null = 500
  effect: { target: FakeElement; getTiming: () => { iterations: number } }
  constructor(
    target: FakeElement,
    public animationName: string,
    iterations = Infinity
  ) {
    this.effect = { target, getTiming: () => ({ iterations }) }
  }
  pause() {
    this.playState = 'paused'
  }
  play() {
    this.playState = 'running'
  }
}

let observerCallback: (entries: { target: FakeElement; isIntersecting: boolean }[]) => void
const observed: FakeElement[] = []

beforeEach(() => {
  observed.length = 0
  vi.stubGlobal('Element', FakeElement)
  vi.stubGlobal('CSSAnimation', FakeCSSAnimation)
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: typeof observerCallback) {
        observerCallback = cb
      }
      observe(el: FakeElement) {
        observed.push(el)
      }
      disconnect() {}
    }
  )
})
afterEach(() => vi.unstubAllGlobals())

function page(animations: FakeCSSAnimation[]) {
  const listeners = new Map<string, (e: { target: unknown }) => void>()
  for (const a of animations) {
    const el = a.effect.target as FakeElement & { getAnimations: () => FakeCSSAnimation[] }
    el.getAnimations = () => animations.filter((x) => x.effect.target === el)
  }
  const root = {
    getAnimations: () => animations,
    addEventListener: (type: string, fn: (e: { target: unknown }) => void) => listeners.set(type, fn),
    removeEventListener: (type: string) => listeners.delete(type),
  }
  return { root: root as unknown as Document, start: (target: unknown) => listeners.get('animationstart')?.({ target }) }
}

describe('pauseOffscreenAnimations', () => {
  it('judges a moving element by its parent, so a marquee track sliding out of its box keeps running', () => {
    const row = new FakeElement()
    const trackA = Object.assign(new FakeElement(), { parentElement: row })
    const trackB = Object.assign(new FakeElement(), { parentElement: row })
    const a = new FakeCSSAnimation(trackA, 'marquee')
    const b = new FakeCSSAnimation(trackB, 'marquee')
    const { root } = page([a, b])
    pauseOffscreenAnimations(root)
    // One observation for the row, none for the tracks themselves.
    expect(observed).toEqual([row])
    observerCallback([{ target: row, isIntersecting: false }])
    expect([a.playState, b.playState]).toEqual(['paused', 'paused'])
    observerCallback([{ target: row, isIntersecting: true }])
    expect([a.playState, b.playState]).toEqual(['running', 'running'])
  })

  it("keeps a frame's copies of one loop on one clock, even a copy that joins while held", () => {
    const row = new FakeElement()
    const first = Object.assign(new FakeElement(), { parentElement: row })
    const late = Object.assign(new FakeElement(), { parentElement: row })
    const a = Object.assign(new FakeCSSAnimation(first, 'marquee'), { currentTime: 1234 })
    const b = Object.assign(new FakeCSSAnimation(late, 'marquee'), { currentTime: 0 })
    const { root, start } = page([a, b])
    pauseOffscreenAnimations(root)
    observerCallback([{ target: row, isIntersecting: false }])
    // The copy hydration adds starts at 0 and is held with its twin's time.
    start(late)
    expect(b.playState).toBe('paused')
    expect(b.currentTime).toBe(1234)
    observerCallback([{ target: row, isIntersecting: true }])
    expect(b.startTime).toBe(a.startTime)
  })

  it('lines the copies up again once a pause that waits for the next frame has taken effect', async () => {
    const row = new FakeElement()
    const first = Object.assign(new FakeElement(), { parentElement: row })
    const copy = Object.assign(new FakeElement(), { parentElement: row })
    // Firefox and WebKit: a paused loop's clock runs on until its pause takes effect next frame.
    let settled!: () => void
    const ready = new Promise<void>((resolve) => (settled = resolve))
    const a = Object.assign(new FakeCSSAnimation(first, 'marquee'), { currentTime: 400, pending: false, ready })
    a.pause = () => {
      a.playState = 'paused'
      a.pending = true
    }
    const b = Object.assign(new FakeCSSAnimation(copy, 'marquee'), { currentTime: 0 })
    const { root } = page([a, b])
    pauseOffscreenAnimations(root)
    observerCallback([{ target: row, isIntersecting: false }])
    expect(b.currentTime).toBe(400)
    // A slow frame later the pause lands, at a later time than the copy was given.
    a.currentTime = 583
    a.pending = false
    settled()
    await ready
    await Promise.resolve()
    await Promise.resolve()
    expect(b.currentTime).toBe(583)
  })

  it('pauses an off-screen loop, plays it again on screen, and leaves finite animations alone', () => {
    const marquee = new FakeElement()
    const reveal = new FakeElement()
    const loop = new FakeCSSAnimation(marquee, 'marquee')
    const once = new FakeCSSAnimation(reveal, 'fade-up', 1)
    const { root } = page([loop, once])
    const stop = pauseOffscreenAnimations(root)
    expect(observed).toEqual([marquee])

    observerCallback([{ target: marquee, isIntersecting: false }])
    expect(loop.playState).toBe('paused')
    expect(once.playState).toBe('running')

    observerCallback([{ target: marquee, isIntersecting: true }])
    expect(loop.playState).toBe('running')
    stop()
  })

  it('holds a marquee track with its own animation-play-state, so the row can still be paused by hand after', () => {
    class FakeHTMLElement extends FakeElement {
      dataset = { hold: 'css' }
      style = { animationPlayState: '' }
    }
    vi.stubGlobal('HTMLElement', FakeHTMLElement)
    const row = new FakeElement()
    const track = Object.assign(new FakeHTMLElement(), { parentElement: row })
    const loop = new FakeCSSAnimation(track, 'marquee')
    const pause = vi.spyOn(loop, 'pause')
    const play = vi.spyOn(loop, 'play')
    const { root } = page([loop])
    pauseOffscreenAnimations(root)
    observerCallback([{ target: row, isIntersecting: false }])
    expect(track.style.animationPlayState).toBe('paused')
    observerCallback([{ target: row, isIntersecting: true }])
    expect(track.style.animationPlayState).toBe('')
    // Either call would make the browser ignore animation-play-state from then on.
    expect(pause).not.toHaveBeenCalled()
    expect(play).not.toHaveBeenCalled()
  })

  it('acts on the latest entry when one delivery holds several for a target', () => {
    const el = new FakeElement()
    const loop = new FakeCSSAnimation(el, 'marquee')
    const { root } = page([loop])
    pauseOffscreenAnimations(root)
    observerCallback([
      { target: el, isIntersecting: false },
      { target: el, isIntersecting: true },
    ])
    expect(loop.playState).toBe('running')
  })

  it('puts a part icon back on the shared clock when it resumes', () => {
    const icon = new FakeElement()
    const hammer = new FakeCSSAnimation(icon, 'part-hammer-swing')
    const { root } = page([hammer])
    pauseOffscreenAnimations(root)
    observerCallback([{ target: icon, isIntersecting: false }])
    expect(hammer.playState).toBe('paused')
    observerCallback([{ target: icon, isIntersecting: true }])
    expect(hammer.startTime).toBe(0)
  })

  it('watches loops that start later, and holds one that starts off screen', () => {
    const el = new FakeElement()
    const anims: FakeCSSAnimation[] = []
    const { root, start } = page(anims)
    pauseOffscreenAnimations(root)
    const first = new FakeCSSAnimation(el, 'flask-rise')
    anims.push(first)
    ;(el as unknown as { getAnimations: () => FakeCSSAnimation[] }).getAnimations = () => anims
    start(el)
    expect(observed).toEqual([el])
    observerCallback([{ target: el, isIntersecting: false }])
    expect(first.playState).toBe('paused')

    const second = new FakeCSSAnimation(el, 'flask-escape')
    anims.push(second)
    start(el)
    expect(second.playState).toBe('paused')
  })

  describe('leaving', () => {
    class FakeAnchor extends FakeElement {
      target = ''
      constructor(
        public href: string,
        private attrs: Record<string, string> = {}
      ) {
        super()
      }
      hasAttribute(name: string) {
        return name in this.attrs
      }
      closest() {
        return this
      }
    }
    beforeEach(() => {
      vi.useFakeTimers()
      vi.stubGlobal('HTMLAnchorElement', FakeAnchor)
      vi.stubGlobal('location', { href: 'https://n8builds.dev/', origin: 'https://n8builds.dev', pathname: '/' })
    })
    afterEach(() => vi.useRealTimers())
    const click = (target: unknown, extra: Partial<MouseEvent> = {}) => ({ button: 0, target, ...extra }) as unknown as MouseEvent

    it('knows a tap that leaves the page from one that stays or opens elsewhere', async () => {
      const { leavesPage } = await import('@/lib/offscreenAnimations')
      expect(leavesPage(click(new FakeAnchor('/blog/beyond-prompting')))).toBe(true)
      expect(leavesPage(click(new FakeAnchor('/#notions')))).toBe(false)
      expect(leavesPage(click(new FakeAnchor('https://github.com/n8watkins')))).toBe(false)
      expect(leavesPage(click(new FakeAnchor('/builds'), { metaKey: true }))).toBe(false)
      expect(leavesPage(click(new FakeAnchor('/card.pdf', { download: '' })))).toBe(false)
      const newTab = new FakeAnchor('/builds')
      newTab.target = '_blank'
      expect(leavesPage(click(newTab))).toBe(false)
    })

    it('holds loops in view on a tap to another page, and plays them again if the page stays', () => {
      const el = new FakeElement()
      const loop = new FakeCSSAnimation(el, 'part-scroll-rewrite')
      const listeners = new Map<string, (e: unknown) => void>()
      ;(el as unknown as { getAnimations: () => FakeCSSAnimation[] }).getAnimations = () => [loop]
      const root = {
        getAnimations: () => [loop],
        addEventListener: (type: string, fn: (e: unknown) => void) => listeners.set(type, fn),
        removeEventListener: () => {},
      } as unknown as Document
      pauseOffscreenAnimations(root)
      observerCallback([{ target: el, isIntersecting: true }])
      expect(loop.playState).toBe('running')

      listeners.get('click')!(click(new FakeAnchor('/builds')))
      expect(loop.playState).toBe('paused')
      // An intersection change while leaving keeps it held.
      observerCallback([{ target: el, isIntersecting: true }])
      expect(loop.playState).toBe('paused')

      vi.advanceTimersByTime(10_000)
      expect(loop.startTime).toBe(0)
    })
  })

  it('plays everything it paused when it stops', () => {
    const el = new FakeElement()
    const loop = new FakeCSSAnimation(el, 'marquee')
    const { root } = page([loop])
    const stop = pauseOffscreenAnimations(root)
    observerCallback([{ target: el, isIntersecting: false }])
    stop()
    expect(loop.playState).toBe('running')
  })
})
