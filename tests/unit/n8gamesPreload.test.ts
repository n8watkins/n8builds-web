import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { HERO_TALL, HERO_WIDE } from '@/components/builds/n8games/breakpoints'
import { GAME_FACES, gameFaceCss, gameFaceStack } from '@/components/builds/n8games/gameFaces'
import LoopVideo, { type LoopClip } from '@/components/builds/n8games/LoopVideo'
import { N8GAMES_GAMES } from '@/data/n8games/games'

// next/font runs only under Next's compiler; the family's two faces are not what these tests are about.
vi.mock('@/components/builds/n8games/fonts', () => ({
  baloo: { variable: 'baloo' },
  nunito: { variable: 'nunito' },
}))

const clip = (name: string): LoopClip => ({
  webm: `/_next/static/media/${name}.webm`,
  mp4: `/_next/static/media/${name}.mp4`,
  poster: `/_next/static/media/${name}-poster.webp`,
  width: 960,
  height: 408,
})

const render = (...props: Parameters<typeof LoopVideo>[0][]) =>
  renderToString(createElement('div', null, ...props.map((p, i) => createElement(LoopVideo, { key: i, ...p }))))

/** The preload links, with their attributes decoded as a browser reads them. */
const preloads = (html: string) => (html.match(/<link rel="preload"[^>]*>/g) ?? []).map((l) => l.replaceAll('&gt;', '>').replaceAll('&lt;', '<'))

describe('LoopVideo: the poster', () => {
  it('preloads a priority clip’s poster at high priority, and gives it as the poster', () => {
    const html = render({ clip: clip('game'), alt: 'a game', label: 'clip', priority: true })
    expect(preloads(html)).toEqual([
      '<link rel="preload" href="/_next/static/media/game-poster.webp" as="image" fetchPriority="high"/>',
    ])
    expect(html).toContain('poster="/_next/static/media/game-poster.webp"')
    expect(html).toContain('preload="metadata"')
    expect(html).toContain('<source src="/_next/static/media/game.webm" type="video/webm"/>')
  })

  it('preloads nothing for a clip further down', () => {
    const html = render({ clip: clip('piece'), alt: 'a piece', label: 'clip' })
    expect(preloads(html)).toEqual([])
    expect(html).toContain('preload="none"')
  })

  it('preloads each crop of the hero only at its own widths, and the page loads only the one that shows', () => {
    const html = render(
      { clip: clip('hero-wide'), alt: 'the room', label: 'clip', priority: true, media: HERO_WIDE, controls: false },
      { clip: clip('hero-tall'), alt: 'the room', label: 'clip', priority: true, media: HERO_TALL, controls: false },
    )
    expect(preloads(html)).toEqual([
      `<link rel="preload" href="/_next/static/media/hero-wide-poster.webp" as="image" fetchPriority="high" media="${HERO_WIDE}"/>`,
      `<link rel="preload" href="/_next/static/media/hero-tall-poster.webp" as="image" fetchPriority="high" media="${HERO_TALL}"/>`,
    ])
    // A browser fetches a poster even for a hidden video, but never a hidden element's background.
    expect(html).not.toContain('poster=')
    expect(html).toContain('background-image:url(&quot;/_next/static/media/hero-wide-poster.webp&quot;)')
    expect(html).toContain('background-image:url(&quot;/_next/static/media/hero-tall-poster.webp&quot;)')
    // Neither has a source until the browser says which one shows, and nothing loads before it plays.
    expect(html).not.toContain('<source')
    expect(html.match(/preload="none"/g)).toHaveLength(2)
  })
})

describe('the hero’s breakpoint', () => {
  const css = readFileSync(join(process.cwd(), 'components/builds/n8games/n8games.module.css'), 'utf8')

  it('meets with no gap and no overlap', () => {
    expect(HERO_WIDE).toBe('(width >= 760px)')
    expect(HERO_TALL).toBe('(width < 760px)')
  })

  it('hides each crop in the stylesheet by the same query that preloads the other', () => {
    expect(css).toMatch(new RegExp(`@media ${escape(HERO_TALL)} \\{\\s*\\.wideOnly \\{\\s*display: none;`))
    expect(css).toMatch(new RegExp(`@media ${escape(HERO_WIDE)} \\{\\s*\\.tallOnly \\{\\s*display: none;`))
    expect(css.match(/\.(wideOnly|tallOnly) \{/g)).toHaveLength(2)
  })
})

describe('game faces', () => {
  it('every game but Who Am I? has its own face, from a content-hashed file', () => {
    for (const game of N8GAMES_GAMES) {
      const face = GAME_FACES[game.theme]
      if (game.theme === 'who') {
        expect(face, game.slug).toBeUndefined()
        continue
      }
      expect(face, game.slug).toBeDefined()
      expect(face!.url, game.slug).toMatch(/\.woff2$/)
    }
  })

  it('declares the face at the URL it preloads, with a metric-matched fallback in the stack', () => {
    const face = GAME_FACES.cork!
    const css = gameFaceCss(face)
    expect(css).toContain(`src:url("${face.url}") format("woff2")`)
    expect(css).toContain('font-display:swap')
    expect(css).toContain("font-family:'n8g Abril Fatface Fallback';src:local(\"Arial\")")
    expect(css).toContain('size-adjust:104.47%')
    expect(gameFaceStack(face)).toBe("'n8g Abril Fatface', 'n8g Abril Fatface Fallback', Georgia, serif")
  })
})

describe('a game page', () => {
  // The page's module graph is large: imported cold inside the first test, it ran
  // past the 5s test limit on a busy machine (2026-12-16), so it loads once, up
  // front, with a budget of its own.
  let GamePage: typeof import('@/components/builds/n8games/GamePage').default
  beforeAll(async () => {
    GamePage = (await import('@/components/builds/n8games/GamePage')).default
  }, 60_000)
  for (const game of N8GAMES_GAMES) {
    it(`${game.slug}: preloads its own face and hero poster, and declares no other game's face`, () => {
      const html = renderToString(createElement(GamePage, { game }))
      const links = preloads(html)
      const fonts = links.filter((l) => l.includes('as="font"'))
      const images = links.filter((l) => l.includes('as="image"'))
      const face = GAME_FACES[game.theme]
      expect(fonts).toEqual(face ? [`<link rel="preload" href="${face.url}" as="font" crossorigin="" type="font/woff2"/>`] : [])
      expect(images).toHaveLength(1)
      expect(images[0]).toMatch(/fetchPriority="high"/)
      expect(images[0]).not.toContain('media=')
      for (const other of Object.values(GAME_FACES)) {
        if (other !== face) expect(html, other!.family).not.toContain(other!.family)
      }
      if (face) expect(html.replaceAll('&#x27;', "'")).toContain(`${face.variable}:${gameFaceStack(face)}`)
    })
  }
})

function escape(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
