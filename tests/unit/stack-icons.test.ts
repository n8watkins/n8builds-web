import { describe, expect, it } from 'vitest'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { cloneElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ai_agents, ai_tools, dev_stack } from '@/data/stack'
import { isInlineSvgIcon, stackIconSrc } from '@/lib/stackIcons'

/**
 * The AI kit's marks as files (lib/stackIcons.ts): each file in
 * public/stack-icons/ is the SVG its mark in data/stack.tsx renders, as a
 * standalone document (its colour kept, its size left to the tile). A changed
 * or new mark fails here until the files are written again:
 * `npx vitest run -u tests/unit/stack-icons.test.ts`.
 */

const PUBLIC = join(__dirname, '../../public')
const tiles = [...ai_agents, ...ai_tools, ...dev_stack].filter((t) => isInlineSvgIcon(t.icon))

/** The mark as a file: no size or class (the tile sizes it), and the SVG namespace a file needs. */
function svgFile(icon: ReactElement) {
  const markup = renderToStaticMarkup(cloneElement(icon as ReactElement<{ className?: string }>, { className: undefined }))
  const svg = markup.replace(/ (width|height)="1em"/g, '')
  return (svg.includes('xmlns=') ? svg : svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')) + '\n'
}

describe('the AI kit mark files', () => {
  it.each(tiles.map((t) => [t.name, t] as const))('%s matches its mark', async (_, tile) => {
    const file = svgFile(tile.icon)
    expect(file).toMatch(/^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
    // Coloured as on the page: its fill comes from the colour the mark sets on itself.
    expect(file).toMatch(/style="color:/)
    await expect(file).toMatchFileSnapshot(join(PUBLIC, stackIconSrc(tile.name)))
  })

  it('keeps no file for a mark that is gone', () => {
    const wanted = new Set(tiles.map((t) => stackIconSrc(t.name).split('/').pop()))
    const files = readdirSync(join(PUBLIC, 'stack-icons'))
    expect(files.filter((f) => !wanted.has(f))).toEqual([])
    expect(new Set(tiles.map((t) => stackIconSrc(t.name))).size).toBe(tiles.length)
  })
})
