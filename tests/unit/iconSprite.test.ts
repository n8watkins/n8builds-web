import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ICONS, build } from '@/scripts/gen-loadout-sprite.mjs'
import * as sprite from '@/lib/icon-sprite/icons.generated'
import { SPRITE_URL, SpriteIcon } from '@/lib/icon-sprite/SpriteIcon'
import { toSprite } from '@/lib/icon-sprite/toSprite'
import { ai_agents, ai_tools, dev_stack } from '@/data/stack'

/**
 * The Loadout's icons are drawn from one cached SVG sprite instead of being
 * inlined (lib/icon-sprite, scripts/gen-loadout-sprite.mjs). These checks keep
 * the generated files current and each sprite icon the same as the react-icons
 * one it replaces.
 */

const require = createRequire(import.meta.url)
const names = Object.values(ICONS).flat() as string[]
const outer = (html: string) => /^<svg ([^>]*)>/.exec(html)![1]
// The attributes a sprite icon moved into its symbol, or that only the markup writer adds.
const attrsOf = (html: string) =>
  Object.fromEntries([...outer(html).matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]).filter(([k]) => !['viewBox', 'xmlns'].includes(k)))

describe('the generated sprite files', () => {
  it('are up to date with the generator', () => {
    for (const [path, text] of Object.entries(build())) {
      expect(readFileSync(path, 'utf8'), `${path} is stale: run node scripts/gen-loadout-sprite.mjs`).toBe(text)
    }
  })

  it('hold one symbol per icon, each with a viewBox and no ids of its own', () => {
    const svg = readFileSync('lib/icon-sprite/loadout-sprite.svg', 'utf8')
    const ids = [...svg.matchAll(/<symbol id="(\w+)" viewBox="[\d. -]+">/g)].map((m) => m[1])
    expect([...ids].sort()).toEqual([...names].sort())
    expect(new Set(ids).size).toBe(ids.length)
    expect(svg.match(/<symbol /g)).toHaveLength(names.length)
    expect(svg).not.toMatch(/\bid="(?!\w+" viewBox)/)
  })

  it('export every icon as a component', () => {
    for (const name of names) expect(typeof (sprite as Record<string, unknown>)[name], name).toBe('function')
  })
})

describe('a sprite icon', () => {
  it('references its symbol in the hashed sprite file', () => {
    const html = renderToStaticMarkup(createElement(sprite.SiClaude))
    expect(html).toContain(`<use href="${SPRITE_URL}#SiClaude">`)
    expect(html).not.toContain('<path')
  })

  it('is the same svg as the react-icons one, bar its path data', () => {
    for (const [mod, list] of Object.entries(ICONS)) {
      const lib = require(mod)
      for (const name of list as string[]) {
        const props = { className: 'size-4 text-red-500', style: { color: 'rgb(1, 2, 3)' }, 'data-brand': 'x' }
        const want = renderToStaticMarkup(createElement(lib[name], props))
        const got = renderToStaticMarkup(createElement((sprite as never)[name], props))
        expect(attrsOf(got), name).toEqual(attrsOf(want))
      }
    }
  })

  it('takes size, color and title as react-icons does', () => {
    const html = renderToStaticMarkup(createElement(sprite.LuKeyRound, { size: 20, color: '#f38020', title: 'Key' }))
    expect(html).toContain('height="20"')
    expect(html).toContain('width="20"')
    expect(html).toContain('style="color:#f38020"')
    expect(html).toContain('<title>Key</title>')
  })

  it('stays out of the accessibility tree where the page hides it, and keeps role=img where react-icons has it', () => {
    expect(renderToStaticMarkup(createElement(sprite.SiGithub, { 'aria-hidden': true }))).toContain('aria-hidden="true"')
    expect(outer(renderToStaticMarkup(createElement(sprite.SiGithub)))).toContain('role="img"')
    expect(outer(renderToStaticMarkup(createElement(sprite.LuTag)))).not.toContain('role=')
  })

  it('always has explicit dimensions, so it cannot shift the layout', () => {
    const html = renderToStaticMarkup(createElement(SpriteIcon, { name: 'SiGithub', kind: 'fill' }))
    expect(html).toContain('height="1em"')
    expect(html).toContain('width="1em"')
  })
})

describe('toSprite', () => {
  it('swaps a react-icons element for the sprite one, keeping its props and key', async () => {
    const { SiClaude } = await import('react-icons/si')
    const swapped = toSprite(createElement(SiClaude, { key: 'k', className: 'c', style: { color: 'red' } }))
    expect(swapped.key).toBe('k')
    expect(renderToStaticMarkup(swapped)).toContain('#SiClaude')
    expect(renderToStaticMarkup(swapped)).toContain('class="c"')
  })

  it('leaves anything else as it was', () => {
    const el = createElement('span', null, 'x')
    expect(toSprite(el)).toBe(el)
    expect(toSprite(undefined)).toBeUndefined()
  })

  it('covers the shared AI kit data: no brand mark keeps its path data inline', () => {
    const marks = [...ai_agents, ...ai_tools, ...dev_stack].map((tile) => ({ name: tile.name, icon: tile.icon }))
    for (const { name, icon } of marks) {
      if (['Pi', 'Piper', 'whisper.cpp'].includes(name)) continue // Pi, PiperMark and GgmlMark: this site's own drawings in data/stack.tsx, not react-icons marks
      const html = renderToStaticMarkup(toSprite(icon as ReactElement))
      expect(html, name).not.toMatch(/<path d="[^"]{120,}"/)
    }
  })
})

describe('the Loadout data', () => {
  it('imports its brand marks from the sprite, not from react-icons', () => {
    for (const file of ['data/loadout.tsx', 'data/buildStacks.tsx', 'components/sections/LoadoutDevTools.tsx']) {
      const source = readFileSync(file, 'utf8')
      expect(source, file).not.toMatch(/from 'react-icons\/(si|bs|fa6|vsc)'/)
    }
  })
})
