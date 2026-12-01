import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PortableTextRenderer } from '@/components/blog/portable-text'

const render = (...blocks: object[]) => renderToStaticMarkup(createElement(PortableTextRenderer, { value: blocks }))

describe('PortableTextRenderer youtube block', () => {
  it('renders a lazy 16:9 no-cookie player with a title and a caption', () => {
    const html = render({ _type: 'youtube', _key: 'v', url: 'https://www.youtube.com/watch?v=vBDP--QD_Og', caption: 'Install it as an app' })
    expect(html).toContain('src="https://www.youtube-nocookie.com/embed/vBDP--QD_Og"')
    expect(html).toContain('loading="lazy"')
    expect(html).toContain('allowFullScreen')
    expect(html).toContain('aspect-video')
    expect(html).toContain('title="YouTube video: Install it as an app"')
    expect(html).toContain('<figcaption')
    expect(html).toContain('Install it as an app')
  })

  it('does not autoplay by default, and allows autoplay in the frame policy', () => {
    const html = render({ _type: 'youtube', _key: 'v', url: 'https://youtu.be/vBDP--QD_Og' })
    expect(html).not.toContain('autoplay=1')
    expect(html).toContain('allow="accelerometer; autoplay;')
  })

  it('autoplays muted, looping and inline when autoplay is on, still lazy, and only once in view', () => {
    const html = render({ _type: 'youtube', _key: 'v', url: 'https://youtu.be/vBDP--QD_Og', autoplay: true })
    expect(html).toContain(
      'src="https://www.youtube-nocookie.com/embed/vBDP--QD_Og?mute=1&amp;loop=1&amp;playlist=vBDP--QD_Og&amp;playsinline=1&amp;enablejsapi=1"',
    )
    // The page starts it with a postMessage command while in view; the URL never starts it on load.
    expect(html).not.toContain('autoplay=1')
    expect(html).toContain('data-autoplay="in-view"')
    expect(html).toContain('loading="lazy"')
  })

  it('has a default title and no caption when none is given', () => {
    const html = render({ _type: 'youtube', _key: 'v', url: 'https://youtu.be/vBDP--QD_Og' })
    expect(html).toContain('title="YouTube video"')
    expect(html).not.toContain('figcaption')
  })

  it.each([[undefined], [''], ['https://example.com/video'], ['javascript:alert(1)']])('renders nothing for url %j', (url) => {
    expect(render({ _type: 'youtube', _key: 'v', url })).toBe('')
  })
})
