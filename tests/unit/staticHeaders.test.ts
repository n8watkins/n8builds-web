import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * public/_headers: pictures and clips in public/ keep their name when they change, so browsers keep
 * them a day, never for good. Rules that match one path join their values, so each folder has one.
 */
const rules = new Map<string, string[]>()
let path = ''
for (const line of readFileSync('public/_headers', 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue
  if (/^\S/.test(line)) rules.set((path = line.trim()), [])
  else rules.get(path)!.push(line.trim())
}
const cacheOf = (rule: string) => rules.get(rule)?.find((h) => h.startsWith('Cache-Control:'))

/** Folders with no pictures a page shows: files for apps, share images for other sites, and license texts. */
const WITHOUT = ['.well-known', 'og', 'third-party']

describe('public/_headers', () => {
  const folders = readdirSync('public', { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !WITHOUT.includes(entry.name))
    .map((entry) => entry.name)

  it.each(folders)('browsers keep what is in /%s for a day', (folder) => {
    expect(cacheOf(`/${folder}/*`)).toBe('Cache-Control: public, max-age=86400')
  })

  it('only hashed build files are kept for good', () => {
    const forGood = [...rules].filter(([, headers]) => headers.some((h) => h.includes('immutable'))).map(([rule]) => rule)
    expect(forGood).toEqual(['/_next/static/*'])
  })
})
