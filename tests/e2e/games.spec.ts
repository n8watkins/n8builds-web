import { test, expect } from '@playwright/test'
import { GAMES } from '../../data/games'
import { N8GAMES_AD, N8GAMES_PAGE, N8GAMES_URL } from '../../data/n8games'
import { HERO } from '../../data/n8games/page'
import { N8GAMES_GAMES } from '../../data/n8games/games'

/**
 * /games: one card per playable game, each with its picture, a line, its tags
 * and a Play button to the game itself. The footer links the page.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

test('lists every game with a Play button to the game, and is titled for the site', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('/games')
  await expect(page).toHaveTitle('Games | n8builds')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Take a break, play something')

  const cards = page.locator('main article')
  await expect(cards).toHaveCount(GAMES.length)
  for (const [i, game] of GAMES.entries()) {
    const card = cards.nth(i)
    await expect(card.getByRole('heading', { level: 2 })).toHaveText(game.name)
    for (const tag of game.tags) await expect(card.getByRole('listitem').filter({ hasText: tag }).first()).toBeVisible()
    const play = card.getByRole('link', { name: new RegExp(`^${game.cta ?? 'Play'}: ${game.name.replace(/[?]/g, '\\?')}`) })
    await expect(play).toHaveAttribute('href', game.href)
    // A game on another site opens in a new tab; the homepage dino stays in this one.
    if (game.href.startsWith('http')) await expect(play).toHaveAttribute('target', '_blank')
    else await expect(play).not.toHaveAttribute('target', /.+/)
  }
})

test('every card picture loads', async ({ page }) => {
  await page.goto('/games')
  const images = page.locator('main article img')
  await expect(images).toHaveCount(GAMES.length * 2 - GAMES.filter((g) => !g.icon.startsWith('/')).length)
  for (const img of await images.all()) {
    await img.scrollIntoViewIfNeeded()
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
  }
})

test('every game\'s picture is made from a content-hashed copy, so it may be cached for a year', async ({ page }) => {
  await page.goto('/games')
  for (const [i, game] of GAMES.entries()) {
    const shot = page.locator('main article').nth(i).locator('img').first()
    const file = game.shot.slice(game.shot.lastIndexOf('/') + 1).replace(/\.webp$/, '')
    expect(decodeURIComponent((await shot.getAttribute('src')) ?? ''), game.slug).toMatch(new RegExp(`^/_next/image\\?url=/_next/static/media/${file}\\.[\\w-]+\\.webp&`))
  }
})

test('n8games card leads to its build page and shows the real room, not the ad\'s render again', async ({ page }) => {
  await page.goto('/games')
  const card = page.locator('main article#n8games')
  await expect(card.getByRole('img', { name: HERO.clip.posterAlt })).toBeVisible()
  await expect(card.getByRole('img', { name: N8GAMES_AD.image.alt })).toHaveCount(0)
  await expect(card.getByRole('link', { name: 'Learn more about n8games' })).toHaveAttribute('href', N8GAMES_PAGE)
})

for (const [path, id] of [['/games', 'n8games-feature']] as const) {
  test(`the n8games ad on ${path}: the render, Play to the games site and Learn more to the build page`, async ({ page }) => {
    await page.goto(path)
    const ad = page.locator(`section#${id}`)
    await ad.scrollIntoViewIfNeeded()
    await expect(ad.getByRole('heading', { level: 2 })).toHaveText(N8GAMES_AD.heading)
    const img = ad.getByRole('img', { name: N8GAMES_AD.image.alt })
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
    const play = ad.getByRole('link', { name: 'Play n8games (opens in a new tab)' })
    await expect(play).toHaveAttribute('href', N8GAMES_URL)
    await expect(play).toHaveAttribute('target', '_blank')
    await expect(ad.getByRole('link', { name: 'Learn more about n8games' })).toHaveAttribute('href', N8GAMES_PAGE)
  })
}

test('the n8games ad keeps its frame while the picture loads: the whole room from 640px, the close crop on a phone', async ({ page }) => {
  for (const [width, ratio, file] of [
    [390, 16 / 10, 'room-action'],
    [1280, 2, 'room-wide'],
  ] as const) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/games')
    const img = page.locator('section#n8games-feature img')
    const box = await img.boundingBox()
    expect(box, `${width}px`).not.toBeNull()
    // At 1280 the words sit beside the picture and may make the row a little taller than 2:1.
    if (width < 1024) expect(Math.abs(box!.width / box!.height - ratio), `${width}px`).toBeLessThan(0.02)
    // Made from the content-hashed copy (lib/media.ts), so it may be cached for a year.
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => decodeURIComponent(el.currentSrc))).toMatch(new RegExp(`/_next/static/media/${file}\\.[\\w-]+\\.webp`))
  }
})

test('the footer links /games', async ({ page }) => {
  await page.goto('/upcoming')
  const link = page.getByRole('contentinfo').getByRole('link', { name: 'Games', exact: true })
  await expect(link).toHaveAttribute('href', '/games')
})

test('the games band on the home page (GamesBandV2): the real room in its frame, one link to n8games, and a chip per playable game', async ({ page }) => {
  await page.goto('/')
  const band = page.locator('section#n8games-band')
  await band.scrollIntoViewIfNeeded()
  await expect(band.getByRole('heading', { level: 2 })).toHaveText("Come play what I've been building.")

  // The clip of the real room, with its still in the frame before (and, under reduced motion, instead of) playing.
  const clip = band.locator('video[data-room-clip]')
  await expect(clip).toHaveCount(1)
  await expect(clip).toBeVisible()
  await expect(clip).toHaveAttribute('aria-label', HERO.clip.alt)
  await expect(clip).toHaveJSProperty('muted', true)
  await expect(clip).toHaveJSProperty('loop', true)
  const poster = await clip.evaluate((el) => getComputedStyle(el).backgroundImage.match(/url\("?([^")]+)"?\)/)?.[1] ?? '')
  expect(poster).toMatch(/hero-(tall|wide)-poster/)
  expect((await page.request.get(poster)).status()).toBe(200)
  // Reduced motion (this file's setting): it stays its still and never plays.
  await expect(clip).toHaveJSProperty('paused', true)
  await expect(clip.locator('source')).toHaveCount(0)
  await expect(band).toContainText('The real room')

  const primary = band.getByRole('link', { name: 'See the games on n8games (opens in a new tab)' })
  await expect(primary).toHaveAttribute('href', N8GAMES_URL)
  await expect(primary).toHaveAttribute('target', '_blank')
  await expect(band.getByRole('link', { name: /^How it's made/ })).toHaveAttribute('href', N8GAMES_PAGE)

  const live = N8GAMES_GAMES.filter((g) => g.play.live)
  const chips = band.locator('[data-game-chip]')
  await expect(chips).toHaveCount(live.length)
  for (const [i, game] of live.entries()) {
    const chip = chips.nth(i)
    await expect(chip).toHaveAccessibleName(`Play ${game.name} (opens in a new tab)`)
    await expect(chip).toHaveAttribute('href', game.play.href)
    await expect(chip).toHaveAttribute('target', '_blank')
    await expect(chip).toHaveText(game.name)
    const img = chip.locator('img')
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
  }
  // The old ad is gone from the home page, and the sidebar's anchor lands on the band.
  await expect(page.locator('section#n8games-ad')).toHaveCount(0)
  await expect(page.locator('#games section#n8games-band')).toHaveCount(1)
  // The owner's tighter line (2026-12-13), and no preview decoration on the live page.
  await expect(band).toContainText("Party games on your friends' phones, nothing to install.")
  await expect(band.locator('[data-band-decor]')).toHaveCount(0)
})

/**
 * The preview's decoration (gamesDecor, /preview/sidebar only): each game's little character on
 * its chip, the robot and the checkered flag by the words. Each picture loads, and none of them
 * covers a word, a link or the room's clip, at every width the owner checks.
 */
for (const [width, height] of [
  [1440, 900],
  [1280, 800],
  [1024, 800],
  [390, 844],
  [320, 568],
] as const) {
  test(`the preview's games band decoration loads and covers no words, links or the clip at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/preview/sidebar')
    const band = page.locator('section#n8games-band')
    await band.scrollIntoViewIfNeeded()
    const live = N8GAMES_GAMES.filter((g) => g.play.live)
    // A character on every chip, whatever else shows at this width.
    await expect(band.locator('li [data-band-decor]')).toHaveCount(live.length)
    // The pictures load lazily: wait for them to take their size.
    const props = band.locator('[data-band-decor]:visible')
    await expect.poll(() => props.count()).toBeGreaterThanOrEqual(live.length + 1)
    for (const img of await props.locator('img').all()) {
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
    }
    // Words (each line's own boxes, not their blocks), links and the clip, against each prop's picture.
    const overlaps = await band.evaluate((root) => {
      const boxes: { what: string; r: DOMRect }[] = []
      const range = document.createRange()
      for (const el of root.querySelectorAll('h2, p, a span, a')) {
        // The chips: each character perches on its own poster's corner on purpose, far above its name.
        if (el.closest('[data-band-decor], ul[aria-label="The games"]')) continue
        if (el.tagName === 'A') {
          boxes.push({ what: `link ${el.textContent?.trim()}`, r: el.getBoundingClientRect() })
          continue
        }
        range.selectNodeContents(el)
        for (const r of range.getClientRects()) if (r.width && r.height) boxes.push({ what: el.textContent?.trim().slice(0, 30) ?? '', r })
      }
      const clip = root.querySelector('video[data-room-clip]')
      if (clip) boxes.push({ what: 'the clip', r: clip.getBoundingClientRect() })
      const hits: string[] = []
      for (const prop of root.querySelectorAll('[data-band-decor] img')) {
        const p = prop.getBoundingClientRect()
        if (!p.width) continue
        for (const b of boxes) {
          if (p.left < b.r.right && p.right > b.r.left && p.top < b.r.bottom && p.bottom > b.r.top) hits.push(`${(prop as HTMLImageElement).src.split('/').pop()} on ${b.what}`)
        }
      }
      return hits
    })
    expect(overlaps).toEqual([])
  })
}

test.describe('the preview decoration moves', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('it bobs only while the band is on screen', async ({ page }) => {
    await page.goto('/preview/sidebar')
    const band = page.locator('section#n8games-band')
    const bob = band.locator('[data-band-decor] > span').first()
    // Off screen at first: nothing runs.
    await expect(band).not.toHaveAttribute('data-decor-run')
    await expect.poll(() => bob.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('paused')
    await band.scrollIntoViewIfNeeded()
    await expect(band).toHaveAttribute('data-decor-run', '')
    await expect.poll(() => bob.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('running')
    // Scrolled away again: it stops.
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(band).not.toHaveAttribute('data-decor-run')
  })
})

test('the preview decoration stands still under reduced motion', async ({ page }) => {
  await page.goto('/preview/sidebar')
  const band = page.locator('section#n8games-band')
  await band.scrollIntoViewIfNeeded()
  for (const bob of await band.locator('[data-band-decor] > span').all()) {
    expect(await bob.evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
  }
})
