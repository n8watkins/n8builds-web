import { test, expect, type Page } from '@playwright/test'

/**
 * A build's case study, as an unlisted preview (owner, 2026-12-16): Scribe's, at
 * /preview/case-study/scribe. Its live demo, two problems, and a flow diagram in
 * each drawn from data: left to right on a wide screen, top to bottom on a phone,
 * readable without touching it, and a yes or no at a question lights that path
 * and says what happens. Nothing on the page scrolls sideways on a small phone.
 */

const PAGE = '/preview/case-study/scribe'

function trackErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`))
  return errors
}

const flow = (page: Page, id: string) => page.locator(`[data-flow="${id}"]`)
const node = (page: Page, flowId: string, id: string) => flow(page, flowId).locator(`[data-flow-node="${id}"]`)
const answer = (page: Page, flowId: string, question: string, a: 'yes' | 'no') =>
  node(page, flowId, question).locator(`[data-flow-answer="${a}"]`)

test('loads unlisted, with the demo and both problems', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto(PAGE)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  // The page's own heading (the demo's window has a heading of its own once it loads).
  await expect(page.locator('[data-case-study-title]')).toHaveText('Scribe: getting your words to the cursor')
  await expect(page.locator('[data-case-demo] [data-build-demo="scribe"]')).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Text that’s ready the moment you let go' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Pasting without losing what you had copied' })).toBeVisible()
  // Each diagram reads whole before anyone touches it: nothing lit, nothing dimmed.
  await expect(page.locator('[data-flow]')).toHaveCount(2)
  await expect(page.locator('[data-flow-node][data-state="idle"]')).toHaveCount(14)
  await expect(flow(page, 'clipboard-loan').locator('[data-flow-outcome]')).toHaveText('Tap yes or no at a question to follow one path.')
  expect(errors).toEqual([])
})

test('a yes or a no lights its path, dims the other and says what happens', async ({ page }) => {
  await page.goto(PAGE)
  const f = flow(page, 'clipboard-loan')
  await f.scrollIntoViewIfNeeded()

  await answer(page, 'clipboard-loan', 'asked', 'yes').click()
  await expect(answer(page, 'clipboard-loan', 'asked', 'yes')).toHaveAttribute('aria-pressed', 'true')
  for (const id of ['save', 'lend', 'asked', 'hand', 'restore']) await expect(node(page, 'clipboard-loan', id)).toHaveAttribute('data-state', 'lit')
  for (const id of ['copied', 'keep', 'timeout']) await expect(node(page, 'clipboard-loan', id)).toHaveAttribute('data-state', 'dim')
  await expect(f.locator('[data-flow-outcome]')).toHaveAttribute('data-tone', 'good')
  await expect(f.locator('[data-flow-outcome]')).toContainText('The app pasted your dictation')

  // The other answer: the path stops at the next question until it is answered too.
  await answer(page, 'clipboard-loan', 'asked', 'no').click()
  await expect(node(page, 'clipboard-loan', 'restore')).toHaveAttribute('data-state', 'dim')
  await expect(node(page, 'clipboard-loan', 'copied')).toHaveAttribute('data-state', 'lit')
  await expect(f.locator('[data-flow-outcome]')).toHaveText('Now answer “Did you copy something new?”')
  await answer(page, 'clipboard-loan', 'copied', 'no').click()
  await expect(node(page, 'clipboard-loan', 'timeout')).toHaveAttribute('data-state', 'lit')
  await expect(f.locator('[data-flow-outcome]')).toHaveAttribute('data-tone', 'fallback')
  await expect(f.locator('[data-flow-outcome]')).toContainText('No app read the text')

  // Show every path puts the diagram back as it started.
  await f.locator('[data-flow-reset]').click()
  await expect(f.locator('[data-flow-node][data-state="idle"]')).toHaveCount(8)

  // A later question answers the ones on the way to it.
  await answer(page, 'phrases', 'cap', 'yes').click()
  await expect(answer(page, 'phrases', 'pause', 'no')).toHaveAttribute('aria-pressed', 'true')
  await expect(node(page, 'phrases', 'capcut')).toHaveAttribute('data-state', 'lit')
  await expect(node(page, 'phrases', 'cut')).toHaveAttribute('data-state', 'dim')
})

test('works by keyboard', async ({ page }) => {
  await page.goto(PAGE)
  const yes = answer(page, 'phrases', 'pause', 'yes')
  await yes.focus()
  await page.keyboard.press('Enter')
  await expect(yes).toHaveAttribute('aria-pressed', 'true')
  await expect(node(page, 'phrases', 'cut')).toHaveAttribute('data-state', 'lit')
  // Tab reaches the other answer, and Space picks it.
  await page.keyboard.press('Tab')
  await expect(answer(page, 'phrases', 'pause', 'no')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(node(page, 'phrases', 'cut')).toHaveAttribute('data-state', 'dim')
  await expect(flow(page, 'phrases').locator('[data-flow-outcome]')).toHaveText('Now answer “Has the phrase reached 25 s?”')
  // The answers are labeled by their question for screen readers.
  await expect(node(page, 'phrases', 'pause').getByRole('group', { name: 'Speech, then 3 s of quiet?' })).toBeVisible()
})

test('runs left to right on a wide screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(PAGE)
  const box = async (id: string) => (await node(page, 'clipboard-loan', id).locator('> div').boundingBox())!
  const [save, lend, asked, copied] = [await box('save'), await box('lend'), await box('asked'), await box('copied')]
  expect(lend.x).toBeGreaterThan(save.x + save.width)
  expect(asked.x).toBeGreaterThan(lend.x + lend.width)
  // The turn goes down a row, one column on.
  expect(copied.y).toBeGreaterThan(asked.y + asked.height)
  expect(copied.x).toBeGreaterThan(asked.x + asked.width)
  await expect(flow(page, 'clipboard-loan').locator('svg path')).toHaveCount(7)
  // The boxes fill the same width as the lines drawn under them, so every line meets its box.
  const lines = (await flow(page, 'clipboard-loan').locator('svg').boundingBox())!
  const grid = (await flow(page, 'clipboard-loan').locator('ol').boundingBox())!
  expect(Math.abs(grid.width - lines.width)).toBeLessThanOrEqual(1)
  expect(Math.abs(grid.height - lines.height)).toBeLessThanOrEqual(1)
})

for (const width of [390, 320]) {
  test(`runs top to bottom with no sideways scroll at ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(PAGE)
    const box = async (id: string) => (await node(page, 'clipboard-loan', id).locator('> div').boundingBox())!
    const [save, lend, asked] = [await box('save'), await box('lend'), await box('asked')]
    expect(lend.y).toBeGreaterThan(save.y + save.height)
    expect(asked.y).toBeGreaterThan(lend.y + lend.height)
    // Readable: the deepest boxes still get most of the width.
    expect((await box('timeout')).width).toBeGreaterThan(width * 0.6)
    for (const id of ['keep', 'timeout']) {
      const b = await box(id)
      expect(b.x + b.width).toBeLessThanOrEqual(width)
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}
