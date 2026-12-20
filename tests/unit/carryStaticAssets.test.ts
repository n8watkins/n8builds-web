// Each deploy keeps the earlier builds' /_next/static files (scripts/carry-static-assets.mjs),
// so a page loaded before a deploy still gets its own scripts and stylesheets after it.
import { describe, expect, it } from 'vitest'
import { KEEP_DAYS, isSafeAssetPath, parseManifest, planCarry } from '@/scripts/carry-static-assets.mjs'

const NOW = new Date('2026-12-20T12:00:00.000Z')
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 24 * 3600 * 1000).toISOString()
const manifest = (current: string[], carried: Record<string, string> = {}) =>
  parseManifest({ version: 1, buildId: 'prev', deployedAt: daysAgo(1), current, carried })

describe('planCarry', () => {
  it('keeps nothing on the first deploy, when the live site has no list', () => {
    expect(planCarry({ previous: null, current: ['/_next/static/chunks/a.js'], now: NOW })).toEqual({})
  })

  it("keeps the live build's files it no longer has, as live until now", () => {
    const previous = manifest(['/_next/static/chunks/old.css', '/_next/static/chunks/same.js'])
    expect(planCarry({ previous, current: ['/_next/static/chunks/same.js', '/_next/static/chunks/new.css'], now: NOW })).toEqual({
      '/_next/static/chunks/old.css': NOW.toISOString(),
    })
  })

  it('keeps what the live build carried, with its own time, until KEEP_DAYS have passed', () => {
    const previous = manifest(['/_next/static/chunks/b.js'], {
      '/_next/static/chunks/recent.js': daysAgo(KEEP_DAYS - 1),
      '/_next/static/chunks/expired.js': daysAgo(KEEP_DAYS + 1),
    })
    expect(planCarry({ previous, current: ['/_next/static/chunks/c.js'], now: NOW })).toEqual({
      '/_next/static/chunks/b.js': NOW.toISOString(),
      '/_next/static/chunks/recent.js': daysAgo(KEEP_DAYS - 1),
    })
  })

  it('counts a file from the time its build was replaced, not when that build went live', () => {
    // A build live for ten days: its files stay a full week after the deploy that replaces it.
    const previous = parseManifest({ version: 1, buildId: 'prev', deployedAt: daysAgo(10), current: ['/_next/static/chunks/x.js'], carried: {} })
    expect(planCarry({ previous, current: [], now: NOW })).toEqual({ '/_next/static/chunks/x.js': NOW.toISOString() })
  })

  it('drops a carried file this build has again', () => {
    const previous = manifest([], { '/_next/static/chunks/back.js': daysAgo(2) })
    expect(planCarry({ previous, current: ['/_next/static/chunks/back.js'], now: NOW })).toEqual({})
  })

  it('keeps the newest files first when there are more than it may keep', () => {
    const previous = manifest([], {
      '/_next/static/chunks/a.js': daysAgo(3),
      '/_next/static/chunks/b.js': daysAgo(1),
      '/_next/static/chunks/c.js': daysAgo(2),
    })
    expect(Object.keys(planCarry({ previous, current: [], now: NOW, maxCarried: 2 }))).toEqual(['/_next/static/chunks/b.js', '/_next/static/chunks/c.js'])
  })
})

describe('parseManifest', () => {
  it('refuses anything that is not a list this script wrote', () => {
    expect(parseManifest(null)).toBeNull()
    expect(parseManifest({ version: 2, current: [], carried: {} })).toBeNull()
    expect(parseManifest({ version: 1, current: 'x', carried: {} })).toBeNull()
  })

  it('leaves out paths outside /_next/static and times that are not times', () => {
    const parsed = parseManifest({
      version: 1,
      buildId: 'b',
      current: ['/_next/static/chunks/a.js', '/../../etc/passwd', '/_next/static/../x'],
      carried: { '/_next/static/media/a.webp': daysAgo(1), '/_next/static/b.js': 'soon', '/index.html': daysAgo(1) },
    })
    expect(parsed?.current).toEqual(['/_next/static/chunks/a.js'])
    expect(parsed?.carried).toEqual({ '/_next/static/media/a.webp': daysAgo(1) })
  })
})

describe('isSafeAssetPath', () => {
  it('accepts the build files Next writes', () => {
    for (const p of [
      '/_next/static/chunks/0bg4q2l3tpvhb.css',
      '/_next/static/chunks/02-mxda_p0bb4.js',
      '/_next/static/media/portrait.a1b2c3.webp',
      '/_next/static/hJmlOxjnMocGanDdbLe50/_ssgManifest.js',
    ])
      expect(isSafeAssetPath(p), p).toBe(true)
  })

  it('refuses paths that climb out or leave /_next/static', () => {
    for (const p of ['/_next/static/../../worker.js', '/_next/static/./a.js', '/_next/static//a.js', '/_next/data/a.json', '_next/static/a.js', '/_next/static/a.js?x=1'])
      expect(isSafeAssetPath(p), p).toBe(false)
  })
})
