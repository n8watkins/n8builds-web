import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/**
 * /agents: a prompt per tool to paste into a coding agent, with its Copy
 * button and the Copy menu, and the plain-text files behind it (/llms.txt,
 * the guides at /agents/<tool>.md, the build pages at /builds/<slug>.md).
 */

const SITE = 'https://n8builds.dev'
const TOOLS = ['pass-env', 'devguard', 'release-kit']

const card = (page: Page, tool: string) => page.getByRole('region', { name: tool, exact: true })

test.describe('/agents', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('shows a prompt for each tool, stays out of search, and has no serious a11y issues', { tag: '@smoke' }, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/agents')
    await expect(page.getByRole('heading', { level: 1, name: 'Set up my tools with your coding agent' })).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    for (const tool of TOOLS) {
      const section = card(page, tool)
      await expect(section.getByText(`Read ${SITE}/agents/${tool}.md and follow it to set up ${tool} `)).toBeVisible()
      await expect(section.getByRole('link', { name: `View the guide for ${tool} (opens in a new tab)` })).toHaveAttribute('href', `/agents/${tool}.md`)
    }
    await expect(card(page, 'pass-env')).toContainText('Phaedrus Raznikov')
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)
    expect(serious).toEqual([])
    expect(errors).toEqual([])
  })

  test('Copy prompt copies the prompt word for word', { tag: '@cross-browser' }, async ({ page, browserName, context }) => {
    if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/agents')
    const section = card(page, 'devguard')
    const prompt = (await section.locator('#devguard-prompt').textContent())!.trim()
    await section.getByRole('button', { name: 'Copy prompt' }).click()
    await expect(section.getByRole('button', { name: 'Copied' })).toBeVisible()
    if (browserName === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(prompt)
  })

  test('the Copy menu works by keyboard, and copies the link and the Markdown', async ({ page, context, browserName }) => {
    // Only Chromium knows these permissions (Firefox and WebKit reject them), so only there is the
    // clipboard read back; elsewhere the trigger's "copied" label shows the copy went through.
    if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/agents')
    const section = card(page, 'release-kit')
    const trigger = section.getByRole('button', { name: 'Copy or open the release-kit guide' })
    await expect(trigger).toBeEnabled()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')

    // Enter opens it on the first item; arrows, Home and End move; Escape closes it and returns focus.
    await trigger.focus()
    await page.keyboard.press('Enter')
    const menu = page.getByRole('menu', { name: 'Copy or open the release-kit guide' })
    await expect(menu).toBeVisible()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const items = menu.getByRole('menuitem')
    await expect(items).toHaveText([/Copy link/, /Copy as Markdown/, /View as Markdown/, /Open in ChatGPT/, /Open in Claude/])
    await expect(items.nth(0)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(items.nth(1)).toBeFocused()
    await page.keyboard.press('End')
    await expect(items.nth(4)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(items.nth(0)).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(items.nth(4)).toBeFocused()
    await page.keyboard.press('Home')
    await expect(items.nth(0)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(trigger).toBeFocused()

    // Up opens it on the last item.
    await page.keyboard.press('ArrowUp')
    await expect(items.nth(4)).toBeFocused()
    await page.keyboard.press('Escape')

    // Copy link, by keyboard.
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(menu).toBeHidden()
    await expect(trigger).toContainText('Link copied')
    if (browserName === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${SITE}/agents/release-kit.md`)

    // Copy as Markdown fetches the guide on the click.
    await trigger.click()
    const fetched = page.waitForResponse((r) => r.url().endsWith('/agents/release-kit.md'))
    await items.nth(1).click()
    expect((await fetched).headers()['content-type']).toBe('text/markdown; charset=utf-8')
    await expect(trigger).toContainText('Markdown copied')
    if (browserName === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^# release-kit: a setup guide for coding agents\n/)

    // Tab and a click outside close it too.
    await trigger.click()
    await expect(menu).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(menu).toBeHidden()
    await trigger.click()
    await page.getByRole('heading', { level: 1 }).click()
    await expect(menu).toBeHidden()
  })

  test('Open in ChatGPT and Claude pass only the guide address and a short prompt', async ({ page }) => {
    await page.goto('/agents')
    await card(page, 'pass-env').getByRole('button', { name: 'Copy or open the pass-env guide' }).click()
    const menu = page.getByRole('menu')
    const expected = `Read ${SITE}/agents/pass-env.md and help me set up pass-env.`
    for (const [name, base] of [
      ['Open in ChatGPT', 'https://chatgpt.com/'],
      ['Open in Claude', 'https://claude.ai/new'],
    ]) {
      const link = menu.getByRole('menuitem', { name: new RegExp(name) })
      await expect(link).toHaveAttribute('target', '_blank')
      const url = new URL((await link.getAttribute('href'))!)
      expect(url.origin + url.pathname).toBe(base)
      expect([...url.searchParams.keys()]).toEqual(['q'])
      expect(url.searchParams.get('q')).toBe(expected)
    }
    await expect(menu.getByRole('menuitem', { name: /View as Markdown/ })).toHaveAttribute('href', '/agents/pass-env.md')
  })

  test('fits a phone, and the menu opens by touch inside the screen', { tag: '@cross-browser' }, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto('/agents')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    const trigger = card(page, 'pass-env').getByRole('button', { name: 'Copy or open the pass-env guide' })
    await expect(trigger).toBeEnabled()
    await trigger.tap()
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    const box = (await menu.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(320)
    // 44px tall for touch (Firefox reports 43.99997 for 2.75rem).
    for (const item of await menu.getByRole('menuitem').all()) expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(43.9)
    await page.getByRole('heading', { level: 1 }).tap()
    await expect(menu).toBeHidden()
    await context.close()
  })
})

test.describe('plain-text files for agents', () => {
  test('/llms.txt is plain text and lists the three guides first', { tag: '@smoke' }, async ({ request }) => {
    const res = await request.get('/llms.txt')
    expect(res.status()).toBe(200)
    expect(res.headers()['content-type']).toBe('text/plain; charset=utf-8')
    const text = await res.text()
    expect(text.startsWith('# n8builds\n\n> ')).toBe(true)
    const guides = [...text.matchAll(/\]\((https:\/\/n8builds\.dev\/agents\/[a-z-]+\.md)\)/g)].map((m) => m[1])
    expect(guides).toEqual(TOOLS.map((t) => `${SITE}/agents/${t}.md`))
  })

  test('each guide is Markdown, and an unknown one is a 404', async ({ request }) => {
    for (const tool of TOOLS) {
      const res = await request.get(`/agents/${tool}.md`)
      expect(res.status()).toBe(200)
      expect(res.headers()['content-type']).toBe('text/markdown; charset=utf-8')
      expect(await res.text()).toMatch(new RegExp(`^# ${tool}: a setup guide for coding agents\\n`))
    }
    expect((await request.get('/agents/nope.md')).status()).toBe(404)
  })

  test('a build page is Markdown at /builds/<slug>.md, and an unknown one is a 404', async ({ request }) => {
    const res = await request.get('/builds/solara.md')
    expect(res.status()).toBe(200)
    expect(res.headers()['content-type']).toBe('text/markdown; charset=utf-8')
    expect(res.headers()['link']).toBe(`<${SITE}/builds/solara>; rel="canonical"`)
    expect(await res.text()).toMatch(/^# Solara\n\n> Know your sun window\n/)
    expect((await request.get('/builds/nope.md')).status()).toBe(404)
  })
})
