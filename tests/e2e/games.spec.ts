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

for (const [path, id] of [
  ['/games', 'n8games-feature'],
  ['/', 'n8games-ad'],
] as const) {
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

test('the games band on the preview (GamesBandV2): the real room in its frame, one link to n8games, and a chip per playable game', async ({ page }) => {
  await page.goto('/preview/sidebar')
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
  // The live homepage keeps the current ad.
  await page.goto('/')
  await expect(page.locator('section#n8games-band')).toHaveCount(0)
  await expect(page.locator('section#n8games-ad')).toHaveCount(1)
})
