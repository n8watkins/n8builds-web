import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { shareApps } from '@/lib/share-apps'

describe('the share card apps', () => {
  const apps = shareApps()

  it('each have a mark that exists in public/', () => {
    for (const app of apps) {
      expect(app.mark, app.name).toBeTruthy()
      expect(existsSync(`public${app.mark}`), `${app.name}: ${app.mark}`).toBe(true)
    }
  })

  it('never show a retired or unlisted project', () => {
    const names = apps.map((a) => a.name)
    for (const gone of ['Asset Arsenal', 'VibeLog', 'Strollz']) expect(names).not.toContain(gone)
  })

  it('have no duplicates: Solara, a build and a What’s cookin’ project, is there once', () => {
    expect(new Set(apps.map((a) => a.mark)).size).toBe(apps.length)
    expect(apps.filter((a) => a.name === 'Solara')).toHaveLength(1)
  })
})
