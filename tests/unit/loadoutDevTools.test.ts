import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { OWN_TOOL_ICONS, buildPhilosophy, devSetup, loadout, people, toolsIBuilt, toolsIUse, type Person } from '@/data/loadout'
import { PersonCard } from '@/components/sections/LoadoutDevTools'

/**
 * The dev-tool lists on /loadout (data/loadout.tsx): tools I built, agent
 * tools I use, and people I follow. Each is a one-entry change, so these
 * checks keep a new entry well formed.
 */

const allCopy = [
  ...toolsIBuilt.flatMap((t) => [t.name, t.pitch, t.detail, t.credit?.note ?? '', ...(t.parts ?? []).flatMap((p) => [p.name, p.text])]),
  buildPhilosophy,
  ...toolsIUse.flatMap((t) => [t.name, t.whatFor]),
  ...devSetup.flatMap((t) => t.groups).flatMap((g) => [g.title, ...g.items.flatMap((i) => [i.name, i.note ?? ''])]),
  ...people.flatMap((c) => [c.name, c.role, c.note]),
]

describe('the loadout dev-tool lists', () => {
  it('builds only public n8watkins repos, and credits the fork', () => {
    for (const tool of toolsIBuilt) {
      expect(tool.github).toMatch(/^https:\/\/github\.com\/n8watkins\/[\w.-]+$/)
    }
    expect(toolsIBuilt.map((t) => t.id)).toEqual(['pass-env', 'dotfiles', 'release-kit', 'devguard', 'demo-kit', 'pr-post'])
    // The dev tools I rely on daily (2026-12-02: after the desktop apps), then the other things I built.
    // pass-env and dotfiles lead (2026-12-13): the two cards with an extra part share the first row.
    expect(toolsIBuilt.filter((t) => t.group === 'dev').map((t) => t.id)).toEqual(['pass-env', 'dotfiles', 'release-kit', 'devguard', 'demo-kit'])
    // My dotfiles hold three smaller tools, each linked into the public repo.
    const dotfiles = toolsIBuilt.find((t) => t.id === 'dotfiles')!
    expect(dotfiles.parts?.map((p) => p.name)).toEqual(['Command guard', 'agent-lock', 'trash'])
    for (const part of dotfiles.parts!) expect(part.href).toMatch(/^https:\/\/github\.com\/n8watkins\/dotfiles[#/]/)
    // PR Post has its own card (The Pull Request Post's, on the homepage), so no group (round 5 of 2026-11-02).
    expect(toolsIBuilt.filter((t) => t.group === 'other').map((t) => t.id)).toEqual([])
    expect(toolsIBuilt.filter((t) => t.group === 'featured').map((t) => t.id)).toEqual(['pr-post'])
    for (const tool of toolsIBuilt) if (tool.demo) expect(tool.demo).toMatch(/^https:\/\//)
    const passEnv = toolsIBuilt.find((t) => t.id === 'pass-env')
    expect(passEnv?.pitch).toBe('Agents use your keys, never see them.')
    expect(passEnv?.credit?.author.name).toBe('Phaedrus Raznikov')
    expect(passEnv?.credit?.org?.name).toBe('Misty Step')
    expect(passEnv?.credit?.note).toBe('my fork adds import, generate and doctor.')
  })

  it('gives every built tool and creator a unique anchor id', () => {
    const ids = [...toolsIBuilt.map((t) => t.id), ...people.map((c) => c.id), ...toolsIUse.map((t) => t.id)]
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/)
  })

  it('credits each used tool to a listed maker, if any, and links its public repo', () => {
    for (const tool of toolsIUse) {
      if (tool.by) expect(people.map((c) => c.id)).toContain(tool.by)
      // Every tool has a GitHub repo (the owner's ask, 2026-11-02), a site only over https.
      expect(tool.github).toMatch(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/)
      if (tool.site) expect(tool.site).toMatch(/^https:\/\//)
    }
    expect(toolsIUse.find((t) => t.id === 'herdr')).toMatchObject({ github: 'https://github.com/herdrdev/herdr', site: 'https://herdr.dev' })
  })

  it('links each creator only over https, no link twice', () => {
    for (const creator of people) {
      expect(creator.links.length).toBeGreaterThan(0)
      expect(new Set(creator.links.map((l) => l.href)).size).toBe(creator.links.length)
      for (const link of creator.links) expect(link.href).toMatch(/^https:\/\//)
    }
  })

  it('follows exactly the owner\'s four people, in order', () => {
    expect(people.map((c) => c.name)).toEqual(['Kun Chen', 'Phaedrus Raznikov', 'Nate Herk', 'Nick Saraev'])
    // Neither has a public GitHub; never add a guessed one (github.com/nicksaraev is dormant since 2018 and unconfirmed).
    for (const id of ['nate-herk', 'nick-saraev']) expect(people.find((c) => c.id === id)?.links.some((l) => l.kind === 'github')).toBe(false)
  })

  it('self-hosts every avatar in public/people/', () => {
    for (const person of people) {
      expect(person.avatar).toMatch(/^\/people\/[a-z0-9-]+\.webp$/)
      expect(existsSync(join(process.cwd(), 'public', person.avatar!))).toBe(true)
    }
  })

  it('links My dev setup only to anchors that exist on the page, site pages, or a repo (the Sentry CLI)', () => {
    const anchors = new Set([
      'workflow',
      // A tool with its own card elsewhere (PR Post) has no card on /loadout.
      ...toolsIBuilt.filter((t) => t.group !== 'featured').map((t) => t.id),
      ...toolsIUse.map((t) => t.id),
      ...people.map((p) => p.id),
    ])
    for (const entry of devSetup.flatMap((t) => t.groups).flatMap((g) => g.items)) {
      if (!entry.href) continue
      if (entry.href.startsWith('#')) expect(anchors, entry.name).toContain(entry.href.slice(1))
      else if (entry.href.startsWith('https://')) expect(entry.href).toMatch(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/)
      else expect(entry.href).toMatch(/^\/[a-z]/)
    }
  })

  it('folds the honorable mentions into Tools I use, herdr first, and leaves gnhf off the list', () => {
    expect(toolsIUse.map((t) => t.id)).toEqual(['herdr', 'no-mistakes', 'chrome-devtools-axi', 'gh-axi', 'firstmate', 'treehouse', 'ccusage'])
    expect(toolsIUse.map((t) => t.id)).not.toContain('gnhf')
  })

  it('keeps every dev setup group, each in one tile, the machine\'s tile first', () => {
    expect(devSetup.flatMap((t) => t.groups.map((g) => g.id))).toEqual([
      'machine',
      'wsl',
      'terminal',
      'workspace',
      'own-tools',
      'editors',
      'agents',
      'agent-tooling',
      'runtimes',
      'shipping',
    ])
    expect(devSetup.filter((t) => t.full).map((t) => t.id)).toEqual(['machine'])
    // Two to a row on a tablet and three on a laptop, after the full-width tile: every row fills.
    const rest = devSetup.filter((t) => !t.full).length
    expect(rest % 2).toBe(0)
    expect(rest % 3).toBe(0)
  })

  it('never uses an em dash in its copy', () => {
    for (const text of allCopy) expect(text).not.toContain('—')
  })

  it('shows no activity block while a person has none (today\'s static cards)', () => {
    for (const person of people) {
      expect(renderToStaticMarkup(createElement(PersonCard, { person }))).not.toContain('Recently shipped')
    }
  })

  it('lists a person\'s newest three public events once the feed fills them', () => {
    const person: Person = {
      ...people[0],
      activity: [
        { kind: 'release', title: 'v2.0.0', repo: 'kunchenguid/no-mistakes', href: 'https://github.com/kunchenguid/no-mistakes/releases/tag/v2.0.0', date: '2026-10-30T18:00:00Z' },
        { kind: 'pull-request', title: 'Faster gates', repo: 'kunchenguid/no-mistakes', href: 'https://github.com/kunchenguid/no-mistakes/pull/1', date: '2026-10-29T18:00:00Z' },
        { kind: 'new-repo', title: 'A new tool', repo: 'kunchenguid/new-tool', href: 'https://github.com/kunchenguid/new-tool', date: '2026-10-28T18:00:00Z' },
        { kind: 'release', title: 'v1.9.0', repo: 'kunchenguid/no-mistakes', href: 'https://github.com/kunchenguid/no-mistakes/releases/tag/v1.9.0', date: '2026-10-20T18:00:00Z' },
      ],
    }
    const html = renderToStaticMarkup(createElement(PersonCard, { person }))
    expect(html).toContain('Recently shipped')
    expect(html).toContain('Release: </span>v2.0.0')
    expect(html).toContain('Pull request: </span>Faster gates')
    expect(html).toContain('New repo: </span>A new tool')
    expect(html).toContain('Oct 30')
    expect(html).not.toContain('v1.9.0')
  })
})

describe('one icon per tool of mine, everywhere', () => {
  const setupItems = devSetup.flatMap((t) => t.groups).flatMap((g) => g.items)
  const mine = Object.values(OWN_TOOL_ICONS) as unknown[]
  const typeOf = (icon: unknown) => (icon as { type?: unknown } | undefined)?.type

  it("gives a tool the same mark in My dev setup and in Tools I've built", () => {
    for (const [id, Icon] of Object.entries(OWN_TOOL_ICONS)) {
      const card = toolsIBuilt.find((t) => t.id === id)
      if (card) expect(typeOf(card.icon), `${id}'s card`).toBe(Icon)
    }
    for (const [name, id] of [
      ['devguard', 'devguard'],
      ['pass-env', 'pass-env'],
      ['release-kit', 'release-kit'],
    ] as const) {
      const chip = setupItems.find((i) => i.name === name)
      expect(chip, name).toBeDefined()
      expect(typeOf(chip!.icon), `${name}'s chip`).toBe(OWN_TOOL_ICONS[id])
    }
  })

  it('never lends one of those marks to anything else', () => {
    const own = new Set(['devguard', 'pass-env', 'release-kit', 'pr-post', 'demo-kit', 'dotfiles'])
    const others = [
      ...setupItems.filter((i) => !own.has(i.name)).map((i) => [i.name, i.icon] as const),
      ...loadout.flatMap((g) => g.items).map((i) => [i.name, i.icon] as const),
    ]
    for (const [name, icon] of others) expect(mine, name).not.toContain(typeOf(icon))
  })
})
