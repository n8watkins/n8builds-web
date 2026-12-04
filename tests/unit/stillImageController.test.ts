import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchStillImage } from '@/components/blog/still-image-controller'

/** Just enough DOM for the controller: a box, its still <img>, and the overlay it creates. */
function fakeEl(tag: string): any {
  const el: any = {
    tag,
    style: { cssText: '', visibility: '' },
    dataset: {} as Record<string, string>,
    children: [] as any[],
    listeners: {} as Record<string, () => void>,
    attrs: {} as Record<string, string>,
    append(...kids: any[]) {
      el.children.push(...kids)
    },
    remove() {
      el.removed = true
      el.parent?.children.splice(el.parent.children.indexOf(el), 1)
    },
    setAttribute(k: string, v: string) {
      el.attrs[k] = v
    },
    addEventListener(type: string, fn: () => void) {
      el.listeners[type] = fn
    },
  }
  return el
}

function setup({ phone = false, reduce = false } = {}) {
  const observers: Array<{ cb: (e: any[]) => void; opts: any }> = []
  const created: any[] = []
  const box = fakeEl('div')
  const still = fakeEl('img')
  box.dataset.stillAnim = 'https://cdn/x.svg?w=1400'
  box.dataset.stillAnimPhone = 'https://cdn/x-phone.svg'
  box.querySelector = () => still
  const append = box.append
  box.append = (...kids: any[]) => {
    kids.forEach((k) => (k.parent = box))
    append(...kids)
  }
  vi.stubGlobal('window', {
    matchMedia: (q: string) => ({
      matches: q.includes('reduce') ? reduce : phone,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  })
  vi.stubGlobal('document', {
    createElement: (tag: string) => {
      const el = fakeEl(tag)
      created.push(el)
      return el
    },
  })
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (e: any[]) => void, opts: any) {
        observers.push({ cb, opts })
      }
      observe() {}
      disconnect() {}
    },
  )
  vi.stubGlobal('Image', class {})
  const stop = watchStillImage(box)
  const watcher = observers.find((o) => Array.isArray(o.opts.threshold))!
  const setVisible = (visible: boolean) =>
    watcher.cb([{ intersectionRatio: visible ? 1 : 0, intersectionRect: { height: 0 }, rootBounds: null }])
  const overlayImgs = () => created.filter((e) => e.tag === 'img')
  return { box, still, setVisible, overlayImgs, created, stop }
}

afterEach(() => vi.unstubAllGlobals())

describe('watchStillImage', () => {
  it('shows the plain animated address first, then a different address on every later showing', () => {
    const { setVisible, overlayImgs, box } = setup()
    setVisible(true)
    setVisible(false)
    setVisible(true)
    setVisible(false)
    setVisible(true)
    const srcs = overlayImgs().map((i) => i.src)
    expect(srcs).toEqual(['https://cdn/x.svg?w=1400', 'https://cdn/x.svg?w=1400&r=2', 'https://cdn/x.svg?w=1400&r=3'])
    expect(new Set(srcs).size).toBe(3)
    expect(box.children).toHaveLength(1) // only the current overlay is left in the box
  })

  it('gives the phone source the same fresh address', () => {
    const { setVisible, created } = setup()
    setVisible(true)
    setVisible(false)
    setVisible(true)
    const sources = created.filter((e) => e.tag === 'source').map((s) => s.srcset)
    expect(sources).toEqual(['https://cdn/x-phone.svg', 'https://cdn/x-phone.svg?r=2'])
  })

  it('keeps the still under reduced motion and removes the overlay when out of view', () => {
    const reduced = setup({ reduce: true })
    reduced.setVisible(true)
    expect(reduced.overlayImgs()).toHaveLength(0)

    const { setVisible, overlayImgs, still, box } = setup()
    setVisible(true)
    overlayImgs()[0].listeners.load()
    expect(still.style.visibility).toBe('hidden')
    expect(box.children).toHaveLength(1)
    setVisible(false)
    expect(box.children).toHaveLength(0)
    expect(still.style.visibility).toBe('')
  })
})
