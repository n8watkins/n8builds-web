import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { stackIconSrc } from '@/lib/stackIcons'
import { TAG_ICONS } from '@/lib/tagIcons'
import { builds } from '@/data/builds'

/** Every tag mapped to a stack mark must point at a file that exists (lib/tagIcons.ts). */
describe('tag pill icons', () => {
  it.each(Object.entries(TAG_ICONS).filter(([, v]) => v !== 'chrome'))('%s has its mark file', (_, icon) => {
    const name = (icon as { stack: string }).stack
    expect(existsSync(join(__dirname, '../../public', stackIconSrc(name)))).toBe(true)
  })

  it('every mapped tag is used by a build', () => {
    const used = new Set(builds.flatMap((b) => b.tags))
    for (const tag of Object.keys(TAG_ICONS)) expect(used.has(tag)).toBe(true)
  })
})
