import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Page, Route } from '@playwright/test'

/**
 * Stands in for demos.n8builds.dev in the browser tests, so CI never depends
 * on it (components/builds/demos/wasm/): the app's latest.json, a stand-in
 * module with the pack's exports (tests/fixtures/demo-pack/demo.js) and its
 * poster. Every response carries the CORS header the real bucket sends.
 *
 * - `entry: 'missing'`: the module is not there (a failed download).
 * - `entry: 'fails'`: the module loads and reports its own failure.
 * - `pulse: true`: shaped like Pulse 0.9.1's real manifest instead (its scenes, a
 *   canvas with a width and no height, the first scene `panel`).
 * - `hold`: the module is answered only once the returned `release` is called,
 *   so a test can see the poster and the loading state first.
 */
export async function stubDemoPack(page: Page, app = 'traybay', options: { entry?: 'ok' | 'missing' | 'fails'; hold?: boolean; pulse?: boolean } = {}) {
  const dir = path.join(process.cwd(), 'tests/fixtures/demo-pack')
  let manifest = readFileSync(path.join(dir, 'latest.json'), 'utf8').replaceAll('traybay', app)
  let script = readFileSync(path.join(dir, 'demo.js'), 'utf8').replaceAll('traybay', app)
  if (options.pulse) {
    const json = JSON.parse(manifest)
    json.demo.canvas = { id: 'canvas', width: 380 }
    json.demo.looks = ['system', 'light', 'dark']
    json.demo.scenes = ['panel', 'history', 'wsl', 'alerts', 'pins', 'update', 'compact'].map((id) => ({ id, title: id }))
    manifest = JSON.stringify(json)
    script = script.replaceAll("'hub'", "'panel'")
  }
  const poster = readFileSync(path.join(process.cwd(), 'public/builds/traybay/demo-poster-dark.webp'))
  const cors = { 'access-control-allow-origin': '*' }
  const requests: string[] = []

  let release = () => {}
  const held = options.hold ? new Promise<void>((resolve) => (release = resolve)) : Promise.resolve()

  if (options.entry === 'fails') await page.addInitScript(() => ((globalThis as { __standInFails?: boolean }).__standInFails = true))

  await page.route('https://demos.n8builds.dev/**', async (route: Route) => {
    const url = new URL(route.request().url())
    requests.push(url.pathname)
    if (url.pathname === `/${app}/latest.json`) {
      return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: manifest })
    }
    if (url.pathname.endsWith('.js')) {
      await held
      if (options.entry === 'missing') return route.fulfill({ status: 404, headers: cors, body: 'Not found' })
      return route.fulfill({ status: 200, contentType: 'text/javascript', headers: cors, body: script })
    }
    if (url.pathname.endsWith('.png')) {
      return route.fulfill({ status: 200, contentType: 'image/webp', headers: cors, body: poster })
    }
    return route.fulfill({ status: 404, headers: cors, body: 'Not found' })
  })

  return { requests, release: () => release() }
}
