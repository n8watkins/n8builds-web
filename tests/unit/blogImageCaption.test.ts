import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PortableTextRenderer } from '@/components/blog/portable-text'

const image = (extra: Record<string, unknown>) => ({
  _type: 'image',
  _key: 'img1',
  url: 'https://cdn.sanity.io/images/p/d/abc-800x600.png',
  width: 800,
  height: 600,
  ...extra,
})

const render = (value: unknown) =>
  renderToStaticMarkup(createElement(PortableTextRenderer, { value: [value] }))

describe('blog body image caption', () => {
  it('shows the caption under the image and keeps alt as the img alt', () => {
    const html = render(image({ alt: 'A dashboard screenshot', caption: 'The new dashboard' }))
    expect(html).toContain('alt="A dashboard screenshot"')
    expect(html).toMatch(/<figcaption[^>]*>The new dashboard<\/figcaption>/)
    expect(html).not.toContain('aria-hidden')
    expect(html).not.toMatch(/<figcaption[^>]*>A dashboard screenshot/)
  })

  it('falls back to showing alt (hidden from screen readers) when there is no caption', () => {
    const html = render(image({ alt: 'A dashboard screenshot' }))
    expect(html).toContain('alt="A dashboard screenshot"')
    expect(html).toMatch(/<figcaption aria-hidden="true"[^>]*>A dashboard screenshot<\/figcaption>/)
  })

  it('treats a blank caption as no caption', () => {
    const html = render(image({ alt: 'Alt text', caption: '   ' }))
    expect(html).toMatch(/<figcaption aria-hidden="true"[^>]*>Alt text<\/figcaption>/)
  })

  it('shows no figcaption without caption or alt', () => {
    expect(render(image({}))).not.toContain('figcaption')
  })

  it('shows a caption even when alt is empty', () => {
    const html = render(image({ caption: 'Only a caption' }))
    expect(html).toContain('alt=""')
    expect(html).toMatch(/<figcaption[^>]*>Only a caption<\/figcaption>/)
  })
})
