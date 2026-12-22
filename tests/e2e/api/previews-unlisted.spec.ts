import { readdirSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { caseStudies } from '../../../data/caseStudies'

/**
 * Every page under app/preview/ stays out of search. The list is read from the
 * folder, so a new preview is checked without adding it anywhere; one whose
 * address has a [parameter] needs its values below, or this fails.
 */
const VALUES: Record<string, string[]> = {
  '/preview/build-log-4/[style]': ['a', 'b', 'c'],
  '/preview/builds/[slug]': ['pulse', 'traybay'],
  '/preview/case-study/[slug]': caseStudies.map((study) => study.slug),
  '/preview/newsletter-email-2/[design]': ['a', 'b', 'c'],
}

const routes = readdirSync('app/preview', { recursive: true, encoding: 'utf8' })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => /(^|\/)page\.(tsx|ts|jsx|js|mdx)$/.test(file))
  // A (group) folder is not part of the address.
  .map((file) => ['/preview', ...file.split('/').slice(0, -1).filter((part) => !/^\(.*\)$/.test(part))].join('/'))
  .sort()

test('every preview page is listed here, with values for its parameters', () => {
  expect(routes.length).toBeGreaterThan(0)
  expect(routes.filter((route) => route.includes('['))).toEqual(Object.keys(VALUES).sort())
})

for (const route of routes) {
  test(`${route} stays out of search`, async ({ request }) => {
    const values = VALUES[route] ?? ['']
    expect(values.length).toBeGreaterThan(0)
    for (const value of values) {
      const path = route.replace(/\[[^\]]+\]/, value)
      const response = await request.get(path, { maxRedirects: 0 })
      expect(response.status(), path).toBe(200)
      const robots = [...(await response.text()).matchAll(/<meta name="robots" content="([^"]*)"/g)].map((m) => m[1])
      expect(robots.length, `${path} has a robots tag`).toBeGreaterThan(0)
      for (const content of robots) expect(content, path).toContain('noindex')
    }
  })
}

test('no preview is in the sitemap, and robots.txt lets crawlers see their noindex', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).toContain('<loc>')
  expect(sitemap).not.toContain('/preview')
  expect(await (await request.get('/robots.txt')).text()).not.toMatch(/^Disallow:\s*\/preview/im)
})
