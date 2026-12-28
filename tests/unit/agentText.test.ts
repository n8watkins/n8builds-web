import { readdirSync } from 'node:fs'
import { join, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { builds } from '@/data/builds'
import { toolsIBuilt } from '@/data/loadout'
import { gamePage } from '@/data/n8games'
import { N8GAMES_GAMES } from '@/data/n8games/games'
import { buildMarkdown, buildMarkdownPath } from '@/lib/agents/build-markdown'
import { GUIDES, guideMarkdown, guidePath, guidePrompt } from '@/lib/agents/guides'
import { llmsText } from '@/lib/agents/llms'
import { askPrompt, chatGptUrl, claudeUrl } from '@/lib/agents/open-in'
import { DOWNLOADS } from '@/lib/downloads'

const SITE = 'https://n8builds.dev'
const POSTS = [
  { title: 'Native first', slug: { current: 'native-first' }, excerpt: 'Why I build native.' },
  { title: 'No excerpt', slug: { current: 'no-excerpt' } },
  { title: undefined, slug: { current: 'untitled' } },
]
const CONTACT = [
  { label: 'Contact form', href: `${SITE}/#contact` },
  { label: 'GitHub', href: 'https://github.com/n8watkins' },
]

/** Every address the site answers, from app/ (static pages and routes) and the data behind the dynamic ones. */
function knownRoutes(): Set<string> {
  const appDir = join(process.cwd(), 'app')
  const fromApp = (readdirSync(appDir, { recursive: true }) as string[])
    .map((file) => file.split(sep).join('/'))
    .filter((file) => /(^|\/)(page|route)\.tsx?$/.test(file) || /(^|\/)sitemap\.ts$/.test(file))
    .map((file) => '/' + file.replace(/\/?(page|route)\.tsx?$/, '').replace(/\/?sitemap\.ts$/, '/sitemap.xml'))
    .map((route) => route.replace(/\/\([^/]+\)/g, '').replace(/^\/\//, '/') || '/')
    .filter((route) => !route.includes('['))
  return new Set([
    '/',
    ...fromApp,
    ...builds.flatMap((b) => [`/builds/${b.slug}`, buildMarkdownPath(b.slug), `/builds/${b.slug}/markdown`]),
    ...N8GAMES_GAMES.map((g) => gamePage(g.slug)),
    ...Object.keys(DOWNLOADS).map((app) => `/download/${app}`),
    ...GUIDES.map((g) => guidePath(g.slug)),
    ...POSTS.flatMap((p) => [`/blog/${p.slug.current}`, `/blog/${p.slug.current}/markdown`]),
  ])
}

const ROUTES = knownRoutes()

/** Every address in a text: Markdown links, bare URLs and mailto links. */
function links(text: string): string[] {
  return [...text.matchAll(/(?:https?:\/\/|mailto:)[^\s)>\]`'"]+/g)].map((m) => m[0].replace(/[.,:;]+$/, ''))
}

/** The site's own links must resolve to a known route; others must be https (or mailto). */
function expectLinksResolve(text: string, where: string) {
  const all = links(text)
  expect(all.length, where).toBeGreaterThan(0)
  for (const link of all) {
    if (link.startsWith(SITE)) {
      const path = new URL(link).pathname
      expect(ROUTES.has(path), `${where}: ${link}`).toBe(true)
    } else {
      expect(link, where).toMatch(/^(https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/|$)|mailto:[^@\s]+@[a-z0-9.-]+$)/)
    }
  }
}

/** No heading is left with nothing under it before the next heading or the end. */
function expectNoEmptySections(text: string, where: string) {
  const lines = text.split('\n')
  lines.forEach((line, i) => {
    if (!/^#{1,3} /.test(line)) return
    const next = lines.slice(i + 1).find((l) => l.trim() !== '')
    expect(next, `${where}: "${line}" has no content`).toBeDefined()
    // A section heading followed directly by another of the same or a higher level is empty.
    const level = line.match(/^#+/)![0].length
    const nextLevel = next!.match(/^(#+) /)?.[1].length
    expect(nextLevel === undefined || nextLevel > level, `${where}: "${line}" is empty`).toBe(true)
  })
}

const expectNoEmDash = (text: string, where: string) => expect(text.includes('\u2014'), `${where} has an em dash`).toBe(false)

const llms = () => llmsText({ guides: GUIDES, builds, tools: toolsIBuilt, posts: POSTS, contact: CONTACT })

describe('llms.txt', () => {
  it('opens with the title and a one-line summary, in the llms.txt form', () => {
    const [title, , summary] = llms().split('\n')
    expect(title).toBe('# n8builds')
    expect(summary).toMatch(/^> \S/)
  })

  it('lists the three tools first, in order, each linked to its guide', () => {
    const text = llms()
    const firstSection = text.split('\n## ')[1]
    expect(firstSection.startsWith('Dev tools')).toBe(true)
    const linked = [...firstSection.matchAll(/^- \[([^\]]+)\]\(([^)]+)\)/gm)].map((m) => [m[1], m[2]])
    expect(linked).toEqual([
      ['pass-env', `${SITE}/agents/pass-env.md`],
      ['devguard', `${SITE}/agents/devguard.md`],
      ['release-kit', `${SITE}/agents/release-kit.md`],
    ])
  })

  it('then every build, the other tools, the notes and the contact, and nothing twice', () => {
    const text = llms()
    const sections = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1])
    expect(sections).toEqual([
      'Dev tools: setup guides for coding agents',
      'Builds',
      'More open-source tools',
      "N8's Notions",
      'Contact',
      'Optional',
    ])
    for (const b of builds.filter((b) => b.slug !== 'release-kit')) expect(text).toContain(`](${SITE}/builds/${b.slug}.md)`)
    expect(text).toContain(`[Native first](${SITE}/blog/native-first/markdown): Why I build native.`)
    expect(text).toContain(`[No excerpt](${SITE}/blog/no-excerpt/markdown)\n`)
    expect(text).not.toContain('untitled')
    expect(text).toContain(`[Contact form](${SITE}/#contact)`)
    const items = [...text.matchAll(/^- \[[^\]]+\]\(([^)]+)\)/gm)].map((m) => m[1])
    expect(new Set(items).size).toBe(items.length)
  })

  it('has one line per item, no empty sections, no em dashes, and only links that resolve', () => {
    const text = llms()
    for (const line of text.split('\n').filter((l) => l.startsWith('- '))) expect(line).toMatch(/^- \[[^\]]+\]\([^)]+\)(: \S.*)?$/)
    expectNoEmptySections(text, 'llms.txt')
    expectNoEmDash(text, 'llms.txt')
    expectLinksResolve(text, 'llms.txt')
  })

  it('leaves out a section with nothing in it', () => {
    const text = llmsText({ guides: GUIDES, builds, tools: toolsIBuilt, posts: [], contact: CONTACT })
    expect(text).not.toContain("## N8's Notions")
    expectNoEmptySections(text, 'llms.txt without posts')
  })
})

describe('build pages as Markdown', () => {
  it.each(builds.map((b) => [b.slug, b] as const))('%s: title, tagline, its page, no empty sections, no em dashes', (slug, build) => {
    const subpages = slug === 'n8games' ? N8GAMES_GAMES.map((g) => ({ name: g.name, path: gamePage(g.slug), line: g.card.line })) : undefined
    const md = buildMarkdown(build, { subpages })
    expect(md.startsWith(`# ${build.name}\n\n> ${build.tagline}\n`)).toBe(true)
    expect(md).toContain(`Page: ${SITE}/builds/${slug}\n`)
    expect(md).toContain(build.solution)
    if (build.github) expect(md).toContain(`Source: ${build.github}`)
    expectNoEmptySections(md, slug)
    expectNoEmDash(md, slug)
    expectLinksResolve(md, slug)
  })

  it('makes site paths absolute', () => {
    const scribe = buildMarkdown(builds.find((b) => b.slug === 'scribe')!)
    expect(scribe).toContain(`Download for Windows: ${SITE}/download/scribe`)
    expect(scribe).not.toMatch(/: \/[a-z]/)
  })
})

describe('setup guides for coding agents', () => {
  const required = ['What it is for', 'When to use it', 'When not to use it', 'Requirements', 'Install', 'First use', 'Check that it worked', 'Rules you must follow', 'Links']

  it.each(GUIDES.map((g) => [g.slug, g] as const))('%s: every part, in order, with links that resolve', (slug, guide) => {
    const md = guideMarkdown(guide)
    expect(md.startsWith(`# ${guide.name}: a setup guide for coding agents\n\n> `)).toBe(true)
    expect([...md.matchAll(/^## (.+)$/gm)].map((m) => m[1])).toEqual(required)
    expect(md).toContain(`Source: ${guide.repo}`)
    expectNoEmptySections(md, slug)
    expectNoEmDash(md, slug)
    expectLinksResolve(md, slug)
    // Fences open and close.
    expect((md.match(/^```/gm) ?? []).length % 2, `${slug}: unclosed code fence`).toBe(0)
  })

  it('keeps the credit for pass-env, created by Phaedrus Raznikov at Misty Step', () => {
    const md = guideMarkdown(GUIDES.find((g) => g.slug === 'pass-env')!)
    expect(md).toContain('Phaedrus Raznikov')
    expect(md).toContain('Misty Step')
  })

  it("tells the agent never to print or ask for a secret's value", () => {
    const md = guideMarkdown(GUIDES.find((g) => g.slug === 'pass-env')!)
    expect(md).toContain("Never print a secret's value, and never ask the person to paste one into chat.")
  })

  it('has a prompt per tool that names only the guide\'s public address', () => {
    for (const guide of GUIDES) {
      const prompt = guidePrompt(guide)
      expect(prompt.startsWith(`Read ${SITE}/agents/${guide.slug}.md and follow it to set up ${guide.name} `)).toBe(true)
      expect(links(prompt)).toEqual([`${SITE}/agents/${guide.slug}.md`])
      expectNoEmDash(prompt, `${guide.slug} prompt`)
      expect(prompt.length).toBeLessThan(260)
    }
  })
})

// 2026-12-21: what the site serves about Scribe is true of the app people download.
describe("Scribe's Markdown", () => {
  const text = buildMarkdown(builds.find((b) => b.slug === 'scribe')!)

  it('says what is true of the download', () => {
    expect(text).toContain('The download is the native app, new in 0.22.')
    expect(text).toContain('**Voice paste**')
    expect(text).toContain('A recording leaves your PC only if you paste it somewhere yourself.')
    expect(text).toMatch(/not code signed/i)
    expect(text).toContain('30 days')
  })

  it('makes no claim the app does not keep, and announces nothing that has not shipped', () => {
    // Since voice paste (0.22.0) a recording can leave the PC: Scribe never uploads it, but you can paste it.
    for (const wrong of [/built and signed/i, /as long as you choose/i, /never leaves/i, /no audio leaves/i, /audio is never uploaded/i, /native coming/i, /coming soon/i, /\bbeta\b/i]) {
      expect(text).not.toMatch(wrong)
    }
  })
})

describe('Open in ChatGPT and Claude', () => {
  it('passes only the public address and a short prompt', () => {
    const prompt = askPrompt(`${SITE}/agents/devguard.md`, 'help me set up devguard.')
    expect(prompt).toBe(`Read ${SITE}/agents/devguard.md and help me set up devguard.`)
    for (const url of [chatGptUrl(prompt), claudeUrl(prompt)]) {
      const parsed = new URL(url)
      expect([...parsed.searchParams.keys()]).toEqual(['q'])
      expect(parsed.searchParams.get('q')).toBe(prompt)
    }
    expect(new URL(chatGptUrl(prompt)).origin).toBe('https://chatgpt.com')
    expect(new URL(claudeUrl(prompt)).origin + new URL(claudeUrl(prompt)).pathname).toBe('https://claude.ai/new')
  })
})
