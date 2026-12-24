import { test, expect, type Page } from '@playwright/test'

/**
 * The home page hero (components/sections/HeroV2.tsx, the home page's own since
 * 2026-12-13): the networking card's grid and running lights behind one centered
 * nameplate - the portrait in its turning ring beside the name, the whoami lines,
 * the prompt -> build -> ship -> repeat chain, the portfolio link, the way down to
 * the Lab and the profiles.
 */

/**
 * The hero at the narrowest phone width still in use (iPhone SE, 1st gen).
 * The section clips its overflow, so text pushed past the screen edge would be
 * cut off silently instead of making the page scroll sideways.
 */

test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, contextOptions: { reducedMotion: 'reduce' } })

test('the heading, tagline and prompt -> repeat chips all fit on a 320px screen', { tag: ['@cross-browser', '@smoke'] }, async ({ page }) => {
  await page.goto('/')
  const hero = page.locator('#home')
  // The chain is prompt -> build -> ship -> repeat, in that order ("idea" was dropped).
  await expect(hero.locator('.n8-cnode')).toHaveText(['prompt', 'build', 'ship', 'repeat'])
  await expect(hero.getByText('idea', { exact: true })).toHaveCount(0)
  const targets = [
    hero.getByRole('heading', { level: 1, name: 'n8builds.dev' }),
    hero.getByText('Think big. Ship fast.'),
    hero.getByText('prompt', { exact: true }),
    hero.getByText('repeat', { exact: true }),
  ]
  for (const target of targets) {
    const box = await target.boundingBox()
    expect(box, `${target} is rendered`).not.toBeNull()
    expect(box!.x, `${target} left edge`).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width, `${target} right edge`).toBeLessThanOrEqual(320)
  }
  expect(await sidewaysCulprits(page)).toEqual({ over: 0, culprits: '' })
})

/**
 * How far the page scrolls sideways (0 if it does not), and on failure the elements that stick
 * out past the edge (clientWidth excludes a desktop scrollbar).
 */
async function sidewaysCulprits(page: Page) {
  const { scroll, client, culprits } = await page.evaluate(() => {
    const client = document.documentElement.clientWidth
    const culprits = [...document.querySelectorAll('body *')]
      .filter((el) => {
        if (el.getBoundingClientRect().right <= client + 0.5) return false
        // Skip anything inside a box that clips it. Stop at <body>: its
        // overflow-y: scroll computes overflow-x to auto, which would skip everything.
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          if (getComputedStyle(p).overflowX !== 'visible') return false
        }
        return true
      })
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.getAttribute('class')).slice(0, 80)}`)
    return { scroll: document.documentElement.scrollWidth, client, culprits }
  })
  return { over: Math.max(0, scroll - client), culprits: scroll > client ? culprits.join(' | ') : '' }
}

/**
 * The portrait (the page's LCP element) fades in with the rest of the hero,
 * in CSS from the server HTML rather than after hydration, and shows at once
 * under reduced motion.
 */
test.describe('the hero portrait', () => {
  test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false })

  const portrait = (page: import('@playwright/test').Page) => page.locator('#home').getByRole('img', { name: /^Nathan Watkins/ })

  /** The portrait's opacity as painted: its own times every ancestor's. */
  const paintedOpacity = (page: import('@playwright/test').Page) =>
    portrait(page).evaluate((img) => {
      let opacity = 1
      for (let el: Element | null = img; el; el = el.parentElement) opacity *= Number(getComputedStyle(el).opacity)
      return opacity
    })

  test.describe('with motion', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } })

    test('fades in from the server HTML and ends fully visible', { tag: '@cross-browser' }, async ({ page }) => {
      // JavaScript off: the entrance must not wait for hydration.
      await page.context().route('**/*.js', (route) => route.abort())
      await page.goto('/')
      const animation = await portrait(page).evaluate((img) => getComputedStyle(img.closest('.hero-portrait-in')!).animationName)
      expect(animation).toBe('hero-portrait-in')
      await expect.poll(() => paintedOpacity(page), { timeout: 5_000 }).toBe(1)
      await expect(portrait(page)).toBeVisible()
    })
  })

  test.describe('on a slow first visit', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } })

    // The bug (2026-11-26): the circle showed a solid black disc (a generic 1x1 placeholder)
    // until the photo arrived, then the photo popped in.
    test('shows a soft version of the portrait, never a black disc, then fades the photo in', { tag: '@cross-browser' }, async ({ page }) => {
      let release!: () => void
      const held = new Promise<void>((resolve) => (release = resolve))
      await page.route('**/_next/image**', async (route) => {
        await held
        await route.continue()
      })
      await page.goto('/', { waitUntil: 'domcontentloaded' })
      const frame = page.locator('#home [data-portrait-frame]')
      await expect(frame).toBeVisible()
      // Past the entrance (0.18s + 0.6s) with the photo still held back.
      // (The frame's own painted opacity: the held photo inside it is transparent on purpose.)
      await expect
        .poll(
          () =>
            frame.evaluate((el) => {
              let opacity = 1
              for (let node: Element | null = el; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity)
              return opacity
            }),
          { timeout: 5_000 }
        )
        .toBe(1)
      const placeholder = await frame.evaluate((el) => getComputedStyle(el).backgroundImage)
      expect(placeholder, 'the placeholder is an image made from the portrait').toMatch(/^url\("data:image\/jpeg;base64,/)
      expect(await portrait(page).evaluate((img: HTMLImageElement) => img.complete), 'the photo is still held back').toBe(false)
      // The placeholder's own pixels (what the circle paints while the photo is held back): a page
      // screenshot would wait on the held request in WebKit, so read the image in the page instead.
      const mean = await frame.evaluate(async (el) => {
        const src = /url\("(.+)"\)/.exec(getComputedStyle(el).backgroundImage)![1]
        const image = new Image()
        image.src = src
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 12
        const context = canvas.getContext('2d')!
        context.drawImage(image, 0, 0, 12, 12)
        const { data } = context.getImageData(0, 0, 12, 12)
        let sum = 0
        for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2]
        return sum / (data.length / 4) / 3
      })
      expect(mean, `the circle's mean brightness while the photo loads (${mean.toFixed(1)} of 255): a black disc is about 0`).toBeGreaterThan(30)
      // The photo arrives: it fades in over the placeholder and ends fully opaque.
      release()
      await expect.poll(() => portrait(page).evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
      await expect.poll(() => portrait(page).evaluate((img) => getComputedStyle(img).opacity), { timeout: 5_000 }).toBe('1')
      await expect(frame).not.toHaveAttribute('data-waiting', '')
    })
  })

  test.describe('with reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } })

    test('is fully visible immediately, with no entrance', async ({ page }) => {
      await page.goto('/', { waitUntil: 'domcontentloaded' })
      expect(await portrait(page).evaluate((img) => getComputedStyle(img.closest('.hero-portrait-in')!).animationName)).toBe('none')
      expect(await paintedOpacity(page)).toBe(1)
    })
  })
})

/**
 * The hero's copy: the heading, the tagline, the whoami lines, the chain and its
 * meter, the portfolio pill and its link, the three profiles and the portrait.
 */
test.describe('the hero content', () => {
  test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false })

  test('has the heading, the tagline and the whoami lines', { tag: '@smoke' }, async ({ page }) => {
    await page.goto('/')
    const hero = page.locator('#home')
    await expect(hero.getByRole('heading', { level: 1, name: 'n8builds.dev' })).toBeVisible()
    await expect(hero.getByText('Think big. Ship fast.', { exact: true })).toBeVisible()
    await expect(hero.locator('[data-terminal-title]')).toHaveText("~/whoami :: Nathan 'N8' Watkins")
    await expect(hero.getByText('AI-first software developer.', { exact: true })).toBeVisible()
    await expect(hero.getByText('I build apps and tools I wish existed.', { exact: true })).toBeVisible()
    // Two lines, and no terminal window around them (the portfolio's hero has that).
    await expect(hero.locator('.whoami-type')).toHaveCount(2)
    await expect(hero).not.toContainText('Shipping with')
    await expect(hero.locator('[data-terminal] .rounded-full')).toHaveCount(0)
  })

  test('shows the chain prompt -> build -> ship -> repeat with its wire meter', { tag: '@smoke' }, async ({ page }) => {
    await page.goto('/')
    const chain = page.locator('#home .fade-in').filter({ has: page.locator('.n8-cnode') })
    await expect(chain.locator('.n8-cnode')).toHaveText(['prompt', 'build', 'ship', 'repeat'])
    await expect(chain.locator('.n8-carrow')).toHaveCount(3)
    // The loop-back wire, and the meter (HeroChainMeter) once it has measured it: a stroke length per chip.
    await expect(chain.locator('svg.n8-loop .n8-loop-base')).toHaveCount(1)
    await expect(chain.locator('svg.n8-loop .n8-loop-comet')).toHaveCount(1)
    await expect
      .poll(() => chain.locator('.n8-cnode').first().evaluate((el) => el.style.getPropertyValue('--n8k')), { message: 'HeroChainMeter measured the chain' })
      .not.toBe('')
  })

  test('shows "Hiring? Check out my portfolio" with a briefcase beside the three profiles', { tag: '@smoke' }, async ({ page }) => {
    await page.goto('/')
    const hero = page.locator('#home')
    const link = hero.getByRole('link', { name: 'Check out my portfolio (opens in a new tab)' })
    // A direct route to the developer portfolio for someone hiring: counted, in a new tab, like every Portfolio link.
    await expect(link).toBeVisible()
    await expect(link.locator('svg')).toHaveCount(1)
    await expect(hero.getByText('Hiring?', { exact: true })).toBeVisible()
    await expect(link).toHaveAttribute('href', '/portfolio?from=hero')
    await expect(link).toHaveAttribute('target', '_blank')
    const hiring = (await link.boundingBox())!
    const socials = hero.getByRole('navigation', { name: 'Social links' })
    await expect(socials.getByRole('link')).toHaveCount(3)
    for (const [name, href] of [
      ['GitHub (opens in a new tab)', 'https://github.com/n8watkins'],
      ['LinkedIn (opens in a new tab)', /linkedin\.com\//],
      ['X (opens in a new tab)', 'https://x.com/n8watkins'],
    ] as const) {
      const social = socials.getByRole('link', { name })
      await expect(social).toBeVisible()
      await expect(social).toHaveAttribute('href', href)
      await expect(social).toHaveAttribute('target', '_blank')
    }
    // From lg up they share one row: "Hiring?" and its button, the way to the Lab, the profiles.
    const lab = (await hero.getByRole('link', { name: "See what I'm building", exact: true }).boundingBox())!
    const question = (await hero.getByText('Hiring?', { exact: true }).boundingBox())!
    const box = (await socials.boundingBox())!
    expect(question.x + question.width).toBeLessThanOrEqual(hiring.x)
    expect(hiring.x + hiring.width).toBeLessThanOrEqual(lab.x)
    expect(lab.x + lab.width).toBeLessThanOrEqual(box.x)
    const middle = (b: { y: number; height: number }) => b.y + b.height / 2
    expect(Math.abs(middle(lab) - middle(hiring)), 'level with the portfolio button').toBeLessThanOrEqual(1)
    expect(Math.abs(middle(lab) - middle(box)), 'level with the profiles').toBeLessThanOrEqual(1)
    // "Hiring?" sits closer to its own button than that button does to the next one.
    expect(hiring.x - (question.x + question.width)).toBeLessThan(lab.x - (hiring.x + hiring.width))
  })

  test('shows the portrait in its ring, beside the name from md up and above it on a phone', async ({ page }) => {
    await page.goto('/')
    const portrait = page.locator('#home').getByRole('img', { name: /^Nathan Watkins/ })
    await expect(portrait).toBeVisible()
    let photo = (await page.locator('#home .hero-portrait-in').boundingBox())!
    let heading = (await page.locator('#home h1').boundingBox())!
    expect(photo.x + photo.width, 'beside the name').toBeLessThanOrEqual(heading.x)
    // Loaded afresh at a phone's size: WebKit's phone emulation (mobile-safari) keeps laying the
    // page out 1280px wide after the viewport shrinks, as a phone's window never resizes like that.
    await page.setViewportSize({ width: 390, height: 844 })
    await page.reload()
    await expect(portrait).toBeVisible()
    photo = (await page.locator('#home .hero-portrait-in').boundingBox())!
    heading = (await page.locator('#home h1').boundingBox())!
    expect(photo.y + photo.height, 'above the name').toBeLessThanOrEqual(heading.y)
  })

  test('the portrait photo is 190px across on a phone (owner, 2026-12-13)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    const frame = page.locator('#home [data-portrait-frame]')
    await expect(frame).toBeVisible()
    const box = (await frame.boundingBox())!
    expect(box.width, 'the photo, inside the 196px ring box and its 3px border').toBeCloseTo(190, 0)
    expect(box.height).toBeCloseTo(190, 0)
  })
})

/** "See what I'm building" (owner, 2026-12-24): the second, quieter button, for visitors who aren't hiring. */
test.describe('the button down to the Lab', () => {
  const labButton = (page: Page) => page.locator('#home').getByRole('link', { name: "See what I'm building", exact: true })
  const portfolio = (page: Page) => page.locator('#home').getByRole('link', { name: /^Check out my portfolio/ })

  for (const [width, height] of [
    [1280, 720],
    [390, 844],
  ]) {
    test.describe(`at ${width}x${height}`, () => {
      test.use({ viewport: { width, height }, hasTouch: width < 768 })

      test('goes down to the Lab in the same tab, its heading in view under the navbar', { tag: width === 390 ? ['@cross-browser', '@smoke'] : [] }, async ({ page }) => {
        await page.goto('/')
        await expect(labButton(page)).toHaveAttribute('href', '#lab')
        await expect(labButton(page)).not.toHaveAttribute('target')
        await labButton(page).click()
        await expect(page).toHaveURL(/\/#lab$/)
        const heading = page.locator('#lab').getByRole('heading', { level: 2, name: 'The Lab' })
        const navbar = page.getByRole('navigation', { name: 'Primary' })
        await expect
          .poll(
            async () => {
              const box = (await heading.boundingBox())!
              const bar = (await navbar.boundingBox())!
              return box.y >= bar.y + bar.height && box.y + box.height <= height / 2
            },
            { message: 'the heading is in the upper half, clear of the navbar', timeout: 10_000 }
          )
          .toBe(true)
      })
    })
  }

  for (const [width, height] of [
    [390, 844],
    [360, 740],
    [320, 568],
  ]) {
    test.describe(`on a ${width}x${height} phone`, () => {
      test.use({ viewport: { width, height } })

      test('stacks under the portfolio button, both 44px tall and inside the screen', { tag: width === 320 ? ['@cross-browser'] : [] }, async ({ page }) => {
        await page.goto('/')
        const main = (await portfolio(page).boundingBox())!
        const lab = (await labButton(page).boundingBox())!
        const question = (await page.locator('#home').getByText('Hiring?', { exact: true }).boundingBox())!
        const socials = (await page.locator('#home').getByRole('navigation', { name: 'Social links' }).boundingBox())!
        for (const box of [main, lab]) {
          expect(box.height).toBeGreaterThanOrEqual(43.9)
          expect(box.x).toBeGreaterThanOrEqual(0)
          expect(box.x + box.width).toBeLessThanOrEqual(width)
        }
        expect(lab.y).toBeGreaterThanOrEqual(main.y + main.height)
        expect(socials.y).toBeGreaterThanOrEqual(lab.y + lab.height)
        // One block: the new button is as wide as "Hiring?" and its button together.
        expect(Math.abs(lab.x - question.x)).toBeLessThanOrEqual(1)
        expect(Math.abs(lab.x + lab.width - (main.x + main.width))).toBeLessThanOrEqual(1)
        if (width >= 360) expect(socials.y + socials.height, 'all of it on the first screen').toBeLessThanOrEqual(height)
        expect(await sidewaysCulprits(page)).toEqual({ over: 0, culprits: '' })
      })
    })
  }

  test('shows a focus ring for the keyboard', async ({ page }) => {
    await page.goto('/')
    // A key press first, so the browser treats the focus as the keyboard's.
    await page.keyboard.press('Tab')
    await labButton(page).focus()
    expect(await labButton(page).evaluate((el) => [getComputedStyle(el).outlineStyle, getComputedStyle(el).outlineWidth])).toEqual(['solid', '2px'])
  })
})

/**
 * The first screen at every size that matters: nothing sticks out sideways, the hero's
 * copy clears the navbar (and, from 1280px, the sidebar rail), and on desktop
 * "What I'm working on" peeks in under the hero, its heading and the top of its card, so the
 * visitor sees there is more. Reduced motion so the scroll reveal doesn't move anything.
 */
for (const [width, height] of [
  [1920, 1080],
  [1440, 900],
  [1280, 800],
  [1024, 768],
  [390, 844],
  [360, 697],
]) {
  test.describe(`the first screen at ${width}x${height}`, () => {
    const phone = width < 768
    test.use({ viewport: { width, height }, hasTouch: phone, contextOptions: { reducedMotion: 'reduce' } })

    const tag = width === 1280 || width === 390 ? ['@cross-browser'] : []

    test('has no sideways scroll and its copy clears the navbar and the sidebar', { tag }, async ({ page }) => {
      await page.goto('/')
      // The site styles its scrollbar (::-webkit-scrollbar), and WebKit then draws a classic 8px one and
      // measures media queries without it, so the sizes here are content widths: widen the window by it.
      const gutter = await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth)
      if (gutter > 0) await page.setViewportSize({ width: width + gutter, height })
      expect(await sidewaysCulprits(page)).toEqual({ over: 0, culprits: '' })

      const navbar = (await page.getByRole('navigation', { name: 'Primary' }).boundingBox())!
      const sidebar = page.getByTestId('home-sidebar')
      const rail = (await sidebar.isVisible()) ? await sidebar.boundingBox() : null
      expect(rail !== null, 'the sidebar shows from 1280px').toBe(width >= 1280)
      const blocks = await page.locator('#home [data-card-block]').all()
      expect(blocks).toHaveLength(4)
      for (const block of blocks) {
        const box = (await block.boundingBox())!
        expect(box.y, 'under the navbar').toBeGreaterThanOrEqual(navbar.y + navbar.height)
        expect(box.x, 'inside the screen, left').toBeGreaterThanOrEqual(0)
        expect(box.x + box.width, 'inside the screen, right').toBeLessThanOrEqual(width + gutter)
        if (rail) {
          const apart = box.x >= rail.x + rail.width || box.x + box.width <= rail.x || box.y >= rail.y + rail.height || box.y + box.height <= rail.y
          expect(apart, 'clear of the sidebar').toBe(true)
        }
      }
    })

    if (!phone) {
      test('shows "What I\'m working on" and the top of its card as a sneak peek', { tag }, async ({ page }) => {
        await page.goto('/')
        const gutter = await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth)
        if (gutter > 0) await page.setViewportSize({ width: width + gutter, height })
        const heading = page.locator('#now').getByRole('heading', { level: 2, name: "What I'm working on" })
        const box = (await heading.boundingBox())!
        // The whole heading is on screen...
        expect(box.y + box.height, 'heading on screen').toBeLessThanOrEqual(height)
        // ...and so is the card's top edge (its gradient border and the start of
        // the title row), but only the top of it.
        const card = await page.locator('#now h2').evaluate((h2) => h2.closest('div.mb-8')!.nextElementSibling!.getBoundingClientRect().top)
        expect(card, 'card top edge on screen').toBeLessThanOrEqual(height - 16)
        expect(card, 'only the top of the card').toBeGreaterThanOrEqual(height - 140)
      })
    }
  })
}

/**
 * The hero never moves after it has loaded: the heading's box right after load is the box
 * 2 seconds later (the whoami lines' space is reserved, and the fonts and the portrait
 * must not push it).
 */
for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(`the heading does not move after load at ${width}x${height}`, { tag: width === 390 ? ['@cross-browser'] : [] }, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/', { waitUntil: 'load' })
    const heading = page.locator('#home h1')
    // Its place in the layout, not its painted box: the entrance (FadeIn) slides it a few
    // pixels with a transform, which moves nothing around it.
    const place = () =>
      heading.evaluate((h) => {
        let x = 0
        let y = 0
        for (let el: HTMLElement | null = h as HTMLElement; el; el = el.offsetParent as HTMLElement | null) {
          x += el.offsetLeft
          y += el.offsetTop
        }
        return { x, y, width: (h as HTMLElement).offsetWidth, height: (h as HTMLElement).offsetHeight }
      })
    const before = await place()
    await page.waitForTimeout(2000)
    expect(await place()).toEqual(before)
  })
}

/**
 * The whoami lines on a phone: the title keeps Nathan's whole name on one line, and each
 * line fits one line (a typed line can't wrap), down to 320px.
 */
test.describe('the whoami lines', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true })

  test('fit on one line each at 375px and at 320px, and the title shows the whole name', { tag: '@cross-browser' }, async ({ page }) => {
    await page.goto('/')
    for (const width of [375, 320]) {
      await page.setViewportSize({ width, height: 812 })
      const terminal = page.locator('#home [data-terminal]')
      await expect(terminal).not.toContainText('$ whoami')
      for (const line of await terminal.locator('.whoami-type').all()) {
        const rows = await line.evaluate((el) => {
          const range = document.createRange()
          range.selectNodeContents(el)
          return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size
        })
        expect(rows, (await line.textContent()) ?? '').toBe(1)
        const box = (await line.boundingBox())!
        expect(box.x, `${width}px: inside the screen, left`).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width, `${width}px: inside the screen, right`).toBeLessThanOrEqual(width - 8)
      }
      const title = page.locator('#home [data-terminal-title]')
      const box = (await title.boundingBox())!
      expect(box.x + box.width).toBeLessThanOrEqual(width - 8)
      // One line, never wrapped, and the whole name shows (nothing cut off).
      expect(box.height).toBeLessThan(24)
      await expect(title).toContainText("Nathan 'N8' Watkins")
      expect(await title.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    }
  })
})

/**
 * Reduced motion: the whole text shows at once and nothing in the hero animates (the lights'
 * canvas is off, the typing, the chain's comet and the entrances are all skipped).
 */
test.describe('the hero with reduced motion', () => {
  test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false, contextOptions: { reducedMotion: 'reduce' } })

  test('shows all the text at once with nothing animating', { tag: '@cross-browser' }, async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' })
    const hero = page.locator('#home')
    await expect(hero.getByText('AI-first software developer.', { exact: true })).toBeVisible()
    await expect(hero.getByText('I build apps and tools I wish existed.', { exact: true })).toBeVisible()
    await expect(hero.getByText('Think big. Ship fast.', { exact: true })).toBeVisible()
    await page.waitForTimeout(500)
    const running = await hero.evaluate((root) =>
      root
        .getAnimations({ subtree: true })
        .filter((a) => a.playState === 'running' && (a.effect?.getComputedTiming().iterations ?? 1) === Infinity)
        .map((a) => (a as CSSAnimation).animationName ?? a.id)
    )
    expect(running, 'no endless animation runs').toEqual([])
    // Nothing is held back by an entrance: every part is fully painted at once.
    for (const el of await hero.locator('h1, .whoami-type, .n8-cnode, nav[aria-label="Social links"]').all()) {
      expect(await el.evaluate((node) => {
        let opacity = 1
        for (let n: Element | null = node; n; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity)
        return opacity
      })).toBe(1)
    }
  })
})

/**
 * The portrait swap (borrowed from the dev portfolio, 2026-10-26): after the
 * page has loaded, a watercolor version fades in and out over the photo.
 * The photo stays the first paint; reduced motion keeps the photo only.
 */
test.describe('the portrait swap', () => {
  test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false })

  const swap = (page: import('@playwright/test').Page) => page.locator('#home img[data-portrait-swap]')
  const shown = (page: import('@playwright/test').Page) => swap(page).evaluate((img) => getComputedStyle(img).opacity)

  test.describe('with motion', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } })

    test('is not in the server HTML, then alternates with the photo', { tag: '@cross-browser' }, async ({ page }) => {
      test.setTimeout(30_000)
      const html = await (await page.request.get('/')).text()
      expect(html).not.toContain('portrait-watercolor')
      await page.goto('/')
      await expect(swap(page)).toHaveCount(1, { timeout: 10_000 })
      await expect.poll(() => shown(page), { timeout: 8_000 }).toBe('1')
      await expect.poll(() => shown(page), { timeout: 8_000 }).toBe('0')
    })

    test('the watercolor never becomes a later LCP than the photo', async ({ page }) => {
      test.setTimeout(30_000)
      await page.addInitScript(() => {
        const w = window as unknown as { __lcp: string[] }
        w.__lcp = []
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as (PerformanceEntry & { element?: Element })[])
            w.__lcp.push(e.element?.getAttribute('src') ?? e.element?.tagName ?? '?')
        }).observe({ type: 'largest-contentful-paint', buffered: true })
      })
      await page.goto('/')
      // Long enough for the watercolor's first fade in.
      await page.waitForTimeout(7000)
      const lcp = await page.evaluate(() => (window as unknown as { __lcp: string[] }).__lcp)
      expect(lcp.length).toBeGreaterThan(0)
      expect(lcp.at(-1), lcp.join(' > ')).not.toContain('watercolor')
    })

    test('holds still while the hero is off screen', { tag: '@cross-browser' }, async ({ page }) => {
      test.setTimeout(30_000)
      await page.goto('/')
      await expect(swap(page)).toHaveCount(1, { timeout: 10_000 })
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      await expect(page.locator('#home')).toHaveAttribute('data-offscreen', '')
      await page.waitForTimeout(1000)
      const before = await shown(page)
      await page.waitForTimeout(7000)
      expect(await shown(page)).toBe(before)
    })
  })

  test.describe('with reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } })

    test('keeps the photo only', async ({ page }) => {
      await page.goto('/')
      await page.waitForTimeout(5000)
      await expect(swap(page)).toHaveCount(0)
      await expect(page.locator('#home').getByRole('img', { name: /^Nathan Watkins/ })).toBeVisible()
    })
  })
})

/**
 * The whoami lines type out on load (2026-10-26), in CSS only: the text is in
 * the server HTML at full size (so it reads without JavaScript and holds its
 * space), a clip-path steps across it, then the prompt returns with a blinking
 * cursor. Reduced motion shows it all at once.
 */
test.describe('the whoami typing', () => {
  test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false })

  const lines = (page: import('@playwright/test').Page) => page.locator('#home [data-terminal] .whoami-type > span')
  const prompt = (page: import('@playwright/test').Page) => page.locator('#home [data-terminal] .whoami-prompt')

  test.describe('with motion', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } })

    test('types each line out from the server HTML, without JavaScript, then shows the prompt', { tag: '@cross-browser' }, async ({ page }) => {
      await page.context().route('**/*.js', (route) => route.abort())
      await page.goto('/')
      await expect(lines(page)).toHaveText(['AI-first software developer.', 'I build apps and tools I wish existed.'])
      // The cursor ends the last line, not a prompt line of its own (2026-11-08).
      await expect(page.locator('#home [data-terminal] p').filter({ has: page.locator('.whoami-prompt') })).toContainText('I build apps and tools I wish existed.')
      await expect(prompt(page)).not.toContainText('$')
      // Pause every animation early on: line 1 part typed, line 2 and the prompt not yet.
      await page.evaluate(() => {
        // Time-based animations only: the Lab's scroll-driven washes run on scroll progress.
        for (const a of document.getAnimations()) {
          if (!(a.timeline instanceof DocumentTimeline)) continue
          a.pause()
          a.currentTime = 900
        }
      })
      const clips = await lines(page).evaluateAll((els) => els.map((el) => getComputedStyle(el).clipPath))
      expect(clips[0]).toMatch(/^inset\(0(px)? [1-9]/) // partly hidden
      expect(clips[1]).toMatch(/^inset\(0(px)? 100%/) // not started
      expect(await prompt(page).evaluate((el) => getComputedStyle(el).opacity)).toBe('0')
      // The lines' space is reserved from the start: typing never moves the layout.
      const height = await page.locator('#home [data-terminal]').evaluate((el) => el.getBoundingClientRect().height)
      // Then let it finish.
      await page.evaluate(() => {
        for (const a of document.getAnimations()) {
          if (a.timeline instanceof DocumentTimeline) a.currentTime = 10_000
        }
      })
      for (const clip of await lines(page).evaluateAll((els) => els.map((el) => getComputedStyle(el).clipPath)))
        expect(clip).toMatch(/^(none|inset\(0(px)?( 0(px|%)?)*\))$/)
      expect(await prompt(page).evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
      expect(await page.locator('#home [data-terminal]').evaluate((el) => el.getBoundingClientRect().height)).toBe(height)
    })
  })

  test.describe('with reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } })

    test('shows the whole text and the prompt at once', { tag: '@cross-browser' }, async ({ page }) => {
      await page.goto('/', { waitUntil: 'domcontentloaded' })
      for (const style of await lines(page).evaluateAll((els) => els.map((el) => [getComputedStyle(el).animationName, getComputedStyle(el).clipPath])))
        expect(style).toEqual(['none', 'none'])
      expect(await prompt(page).evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
      await expect(lines(page).first()).toBeVisible()
    })
  })
})

/**
 * The prompt chip's comet (2026-10-26) starts exactly where the loop-back
 * wire lands on the chip, near its bottom-left corner, at every width
 * (HeroChainMeter measures it), and still ends at 3 o'clock by the arrow.
 */
for (const width of [1280, 375, 320]) {
  test(`the prompt comet starts where the wire lands, at ${width}px`, { tag: width === 375 ? '@cross-browser' : [] }, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    const chip = page.locator('#home .n8-cnode').first()
    await expect(chip).toHaveText('prompt')
    // The server HTML carries a fallback angle (153deg, a few px off at some
    // sizes); HeroChainMeter replaces it with the measured one once hydrated,
    // which can take a moment (WebKit), so wait for the measured value.
    const measure = () => chip.evaluate((el) => {
      const start = parseFloat(el.style.getPropertyValue('--n8start'))
      const k = parseFloat(el.style.getPropertyValue('--n8k'))
      // The comet's head is 90deg ahead of the gradient's start, clockwise from 12 o'clock.
      const head = ((start + 90) * Math.PI) / 180
      const box = el.getBoundingClientRect()
      const cx = box.left + box.width / 2
      const cy = box.top + box.height / 2
      const dx = Math.sin(head)
      const dy = -Math.cos(head)
      // Where that ray leaves the chip's box.
      const t = Math.min(dx ? Math.abs(box.width / 2 / dx) : Infinity, dy ? Math.abs(box.height / 2 / dy) : Infinity)
      const hit = { x: cx + dx * t, y: cy + dy * t }
      const svg = el.closest('.fade-in')!.querySelector<SVGSVGElement>('.n8-loop')!
      const path = svg.querySelector<SVGPathElement>('.n8-loop-base')!
      const p = path.getPointAtLength(path.getTotalLength())
      const sb = svg.getBoundingClientRect()
      const land = { x: sb.left + (p.x * sb.width) / svg.viewBox.baseVal.width, y: sb.top + (p.y * sb.height) / svg.viewBox.baseVal.height }
      return { gap: Math.hypot(hit.x - land.x, hit.y - land.y), end: (start + 90 + 225 * k) % 360 }
    })
    await expect.poll(async () => (await measure()).gap, { message: 'px between the comet start and the wire landing' }).toBeLessThanOrEqual(1.5)
    const { end } = await measure()
    expect(Math.abs(end - 90), 'ends at 3 o\'clock').toBeLessThanOrEqual(0.5)
  })
}


/**
 * The grid fades out evenly on every side (owner, 2026-12-13: "a gradient fade
 * out that's clear on all sides"): its lines fill the whole hero at any width
 * (no edge where a fixed-width grid used to end), the fade is one ellipse
 * (components/sections/HeroField.ts), and the racing lights only ever paint
 * inside it, never out where the grid has faded away.
 */
test.describe('the hero grid fade', () => {
  test.use({ hasTouch: false, contextOptions: { reducedMotion: 'no-preference' } })
  // It watches the lights for a few seconds, reading the whole canvas each time.
  test.slow()

  for (const [width, height] of [[1440, 900], [1280, 800], [1920, 1080], [2560, 1300], [390, 844]]) {
    test(`the grid fills the hero and its lights stay inside the fade at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      const field = page.locator('#home [data-hero-field]')
      const hero = await page.locator('#home').boundingBox()
      // The lines reach every edge of the hero, and the mask fades them out on all sides.
      const { lines, mask } = await field.evaluate((el) => {
        const lines = el.firstElementChild!.getBoundingClientRect()
        const css = getComputedStyle(el)
        return { lines: { x: lines.x, width: lines.width, height: lines.height }, mask: css.maskImage || css.getPropertyValue('-webkit-mask-image') }
      })
      expect(lines.x).toBeCloseTo(hero!.x, 0)
      expect(lines.width).toBeCloseTo(hero!.width, 0)
      expect(lines.height).toBeCloseTo(hero!.height, 0)
      expect(mask).toMatch(/^radial-gradient\(/)

      // Sample the lights' canvas for a few seconds: every painted pixel is inside the field's
      // lights ellipse, give or take the glow round a light (9px).
      const canvas = page.locator('#home canvas[data-card-lights]')
      let painted = 0
      let farthest = 0
      let limit = 0
      for (let i = 0; i < 16; i++) {
        const sample = await canvas.evaluate((el: HTMLCanvasElement) => {
          const box = el.getBoundingClientRect()
          const css = getComputedStyle(el.parentElement!)
          const f = (name: string) => parseFloat(css.getPropertyValue(name)) / 100
          const [cx, cy, rx, ry, reach] = ['--field-cx', '--field-cy', '--field-rx', '--field-ry', '--field-lights'].map(f)
          // The ellipse's radii in px, as the mask draws them: max(rx, rx-min) across, ry down.
          const radiusX = Math.max(rx * box.width, parseFloat(css.getPropertyValue('--field-rx-min')))
          const radiusY = ry * box.height
          const scale = el.width / box.width
          const data = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data
          let painted = 0
          let farthest = 0
          // Every other pixel: a light's line is drawn across at least two.
          for (let y = 0; y < el.height; y += 2) {
            for (let x = 0; x < el.width; x += 2) {
              if (data[(y * el.width + x) * 4 + 3] <= 4) continue
              painted++
              const px = x / scale
              const py = y / scale
              farthest = Math.max(farthest, Math.hypot((px - cx * box.width) / radiusX, (py - cy * box.height) / radiusY))
            }
          }
          const glow = 10 / Math.min(radiusX, radiusY)
          return { painted, farthest, limit: reach + glow }
        })
        painted += sample.painted
        farthest = Math.max(farthest, sample.farthest)
        limit = sample.limit
        await page.waitForTimeout(250)
      }
      expect(painted, 'the lights ran while sampled').toBeGreaterThan(0)
      expect(farthest, 'the farthest painted light pixel, in field radii').toBeLessThanOrEqual(limit)
    })
  }
})
