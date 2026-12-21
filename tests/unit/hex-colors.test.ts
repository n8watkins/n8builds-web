// A ratchet against new hand-typed colors: colors come from the theme
// (docs/design/DESIGN.md, Color). The hex literals that were already there are
// counted per .tsx file in hex-colors.baseline.json, and a file may not gain
// one. When a file loses some, lower its number (or delete its line), so they
// cannot creep back:
//   UPDATE_HEX_BASELINE=1 npx vitest run tests/unit/hex-colors.test.ts
// The preview areas are left out, as they are in design-tokens.test.ts.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = process.cwd()
const BASELINE = 'tests/unit/hex-colors.baseline.json'
const LEFT_OUT = ['app/preview', 'components/kit', 'components/wire']
const HEX = /(?<![\w&/])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi

/** Comments are prose ("#397", "the old #050812"), not colors on the page. */
const withoutComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')

const count = (code: string) => withoutComments(code).match(HEX)?.length ?? 0

function counts(dir: string, found: Record<string, number> = {}) {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`
    if (LEFT_OUT.includes(path)) continue
    if (entry.isDirectory()) counts(path, found)
    else if (path.endsWith('.tsx')) {
      const n = count(readFileSync(join(ROOT, path), 'utf8'))
      if (n > 0) found[path] = n
    }
  }
  return found
}

describe('hand-typed hex colors in .tsx files', () => {
  it('counts colors and skips comments, anchors and ids', () => {
    expect(count('<p className="text-[#9cadc5]/80" style={{ color: "#FFF" }} />')).toBe(2)
    expect(count('// see #397\n/* #050812 */\n<a href="/#contact" data-x="&#8217;" />')).toBe(0)
  })

  it('has no more of them in any file than the baseline', () => {
    const now = { ...counts('app'), ...counts('components') }
    if (process.env.UPDATE_HEX_BASELINE) {
      const sorted = Object.fromEntries(Object.entries(now).sort(([a], [b]) => (a < b ? -1 : 1)))
      writeFileSync(join(ROOT, BASELINE), `${JSON.stringify(sorted, null, 2)}\n`)
    }
    const baseline = JSON.parse(readFileSync(join(ROOT, BASELINE), 'utf8')) as Record<string, number>
    const added = Object.entries(now)
      .filter(([file, n]) => n > (baseline[file] ?? 0))
      .map(([file, n]) => `${file}: ${n} hex colors, baseline ${baseline[file] ?? 0}. Use a theme color (app/globals.css @theme).`)
    expect(added).toEqual([])
    const removed = Object.entries(baseline)
      .filter(([file, n]) => (now[file] ?? 0) < n)
      .map(([file, n]) => `${file}: ${now[file] ?? 0} hex colors, baseline ${n}. Lower the baseline (see the top of this test).`)
    expect(removed).toEqual([])
  })
})
