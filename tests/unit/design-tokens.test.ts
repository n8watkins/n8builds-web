// docs/design/tokens.json says what the site's design values are. Each color and
// font token names where it comes from, and this test checks that source, so the
// file cannot drift from app/globals.css (the Tailwind v4 @theme), Tailwind's own
// theme.css, app/layout.tsx or the code.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = process.cwd()
const read = (file: string) => readFileSync(join(ROOT, file), 'utf8')
const tokens = JSON.parse(read('docs/design/tokens.json')) as Record<string, unknown>

type Source =
  | { kind: 'css-var'; file: string; name: string; selector?: string }
  | { kind: 'tailwind'; name: string }
  | { kind: 'contains'; file: string; text: string }
  | { kind: 'usage'; class: string; min: number }
type Token = { value?: string; source?: Source }

/** Every object in the file that is a token: it has a `source`, or sits in `colors` or `typography.families`. */
function collect(node: unknown, path: string[], out: { path: string; token: Token }[]) {
  if (!node || typeof node !== 'object') return
  const obj = node as Record<string, unknown>
  if ('source' in obj || ('role' in obj && 'value' in obj)) {
    out.push({ path: path.join('.'), token: obj as Token })
    return
  }
  for (const [key, child] of Object.entries(obj)) collect(child, [...path, key], out)
}
const all: { path: string; token: Token }[] = []
collect(tokens, [], all)
const mustHaveSource = all.filter(({ path }) => path.startsWith('colors.') || path.startsWith('typography.families.'))

const norm = (s: string) => s.replace(/\s+/g, ' ').replace(/"/g, "'").trim()

/** The value of `--name` in a CSS file, from the first `selector { ... }` block when one is given, else anywhere. */
function cssVar(css: string, name: string, selector?: string): string | undefined {
  let scope = css
  if (selector) {
    const block = new RegExp(`^\\s*${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`, 'm').exec(css)
    if (!block) return undefined
    scope = block[1]
  }
  const m = new RegExp(`${name.replace(/[-]/g, '\\-')}\\s*:\\s*([^;]+);`).exec(scope)
  return m ? norm(m[1]) : undefined
}

function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`
    // The preview areas are in flux (docs/design/DESIGN.md says what counts as the site).
    if (rel === 'app/preview' || rel === 'components/kit') continue
    if (entry.isDirectory()) sourceFiles(rel, found)
    else if (/\.(tsx|ts|css)$/.test(entry.name)) found.push(rel)
  }
  return found
}
let corpus: string | undefined
const code = () => (corpus ??= [...sourceFiles('app'), ...sourceFiles('components')].map(read).join('\n'))

function usageCount(cls: string): number {
  const escaped = cls.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
  // Not followed by a digit or a dot, so `bg-white/4` does not count `bg-white/40` or `bg-white/4.5`.
  return code().match(new RegExp(`${escaped}(?![\\d.])`, 'gi'))?.length ?? 0
}

describe('docs/design/tokens.json', () => {
  it('has color and font tokens to check', () => {
    expect(mustHaveSource.length).toBeGreaterThan(20)
  })

  it('names a source for every color and font token', () => {
    const missing = mustHaveSource.filter(({ token }) => !token.source).map(({ path }) => path)
    expect(missing).toEqual([])
  })

  const tailwind = read('node_modules/tailwindcss/theme.css')

  for (const { path, token } of all.filter(({ token }) => token.source)) {
    const source = token.source as Source
    it(`${path} matches its source`, () => {
      switch (source.kind) {
        case 'css-var': {
          expect(cssVar(read(source.file), source.name, source.selector), `${source.name} in ${source.file}`).toBe(norm(token.value ?? ''))
          break
        }
        case 'tailwind': {
          expect(cssVar(tailwind, source.name), `${source.name} in tailwindcss/theme.css`).toBe(norm(token.value ?? ''))
          break
        }
        case 'contains': {
          expect(norm(read(source.file))).toContain(norm(source.text))
          break
        }
        case 'usage': {
          expect(usageCount(source.class), `uses of ${source.class}`).toBeGreaterThanOrEqual(source.min)
          break
        }
      }
    })
  }

  it('points the sans family at a font file that exists', () => {
    const families = (tokens.typography as { families: { sans: { file: string } } }).families
    expect(existsSync(join(ROOT, families.sans.file))).toBe(true)
  })

  it('declares the sans weight range the layout loads', () => {
    const families = (tokens.typography as { families: { sans: { weights: string } } }).families
    expect(read('app/layout.tsx')).toContain(`weight: '${families.sans.weights}'`)
  })
})
