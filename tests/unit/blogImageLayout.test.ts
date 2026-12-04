import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PortableTextRenderer, splitFirstWord } from '@/components/blog/portable-text'

// Fixture data: the real posts have no phone versions or display widths yet.
const image = (extra: Record<string, unknown> = {}) => ({
  _type: 'image',
  _key: 'img1',
  url: 'https://cdn.sanity.io/images/p/d/wide-2000x800.png',
  width: 2000,
  height: 800,
  alt: 'A wide diagram',
  ...extra,
})

const render = (...value: unknown[]) =>
  renderToStaticMarkup(createElement(PortableTextRenderer, { value }))

describe('image phone version', () => {
  const phone = { mobileUrl: 'https://cdn.sanity.io/images/p/d/tall-800x1000.png', mobileWidth: 800, mobileHeight: 1000 }

  it('renders a picture with a below-640px source that carries its own size', () => {
    const html = render(image(phone))
    expect(html).toContain('<picture>')
    expect(html).toMatch(/<source media="\(max-width: 639px\)" srcSet="https:\/\/cdn\.sanity\.io\/images\/p\/d\/tall-800x1000\.png\?[^"]*" width="800" height="1000"\/>/)
    // The main image is the fallback img, with its own size, still lazy and with the shared alt.
    expect(html).toMatch(/<img src="https:\/\/cdn\.sanity\.io\/images\/p\/d\/wide-2000x800\.png\?[^"]*" alt="A wide diagram" width="2000" height="800" loading="lazy"/)
  })

  it('shares the caption between the two versions (one figcaption)', () => {
    const html = render(image({ ...phone, caption: 'Shared caption' }))
    expect(html.match(/<figcaption/g)).toHaveLength(1)
    expect(html).toContain('Shared caption')
  })

  it('renders exactly the old markup when no phone version is set', () => {
    const html = render(image())
    expect(html).not.toContain('<picture')
    expect(html).not.toContain('<source')
    expect(html).toContain('<img src=')
  })

  it('ignores a phone version with no size (it could not reserve its space)', () => {
    expect(render(image({ mobileUrl: phone.mobileUrl }))).not.toContain('<picture')
  })

  it('holds a portrait main image to its capped width from 640px up', () => {
    const html = render(image({ ...phone, width: 800, height: 1600 }))
    expect(html).toContain('sm:w-[var(--fig-w)]')
    expect(html).toContain('--fig-w:min(100%, calc(min(70vh, 640px) * 800 / 1600))')
  })
})

describe('image display width', () => {
  it('caps a narrow image at 520px, centered, from 640px up', () => {
    const html = render(image({ displayWidth: 'narrow' }))
    expect(html).toContain('sm:mx-auto sm:max-w-[520px]')
  })

  it.each([undefined, 'full'])('keeps the full column for %s', (displayWidth) => {
    expect(render(image({ displayWidth }))).not.toContain('max-w-[520px]')
  })
})

describe('embeds', () => {
  it('holds a YouTube block to 550px, centered, from 640px up', () => {
    const html = render({ _type: 'youtube', _key: 'y1', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })
    expect(html).toMatch(/<figure class="[^"]*mx-auto sm:max-w-\[550px\]/)
  })
})

describe('splitFirstWord', () => {
  it('splits the first word off plain text', () => {
    expect(splitFirstWord('had Claude build')).toEqual({ head: 'had', tail: [' Claude build'] })
  })

  it('keeps later children in the tail', () => {
    const el = createElement('strong', { key: 'b' }, 'bold')
    expect(splitFirstWord(['one two', el])).toEqual({ head: 'one', tail: [' two', el] })
  })

  it('has no head when the link starts with an element or is empty', () => {
    expect(splitFirstWord([createElement('em', { key: 'e' }, 'x'), 'y']).head).toBeNull()
    expect(splitFirstWord('').head).toBeNull()
  })
})

describe('source icon links', () => {
  const link = (text: string) => ({
    _type: 'block',
    _key: 'b1',
    style: 'normal',
    markDefs: [{ _key: 'l1', _type: 'link', href: 'https://claude.com/x' }],
    children: [{ _type: 'span', _key: 's1', text, marks: ['l1'] }],
  })

  it('puts the icon and the first word in one nowrap unit inside one underlined span', () => {
    const html = render(link('had Claude build'))
    expect(html).toMatch(/<span class="underline [^"]*"><span data-source-unit="true" class="whitespace-nowrap"><svg[^>]*>.*<\/svg>had<\/span> Claude build<\/span>/)
    // One underlined span only: the underline is continuous across the link.
    expect(html.match(/class="underline /g)).toHaveLength(1)
    expect(html).not.toContain('⁠')
  })
})
