#!/usr/bin/env node
// The card as a PDF for the owner's phone (docs/DECISIONS.md, "Networking card", "The card PDF").
//
//   pass-env run -- node scripts/card-pdf.mjs --out <path>
//
// Page 1 is the code that opens /card (?src=pdf, which /card accepts as the
// printed card: no number, lib/card-token.ts cardAccess), page 2 a contact code (vCard) with the
// n8builds number, page 3 a contact code with the personal number. The numbers
// come only from CARD_PHONE_BUSINESS and CARD_PHONE_PERSONAL (E.164, from the
// secrets store through .env.pass), so they are never in the repo, the built
// site, a commit or a log. The PDF is refused anywhere inside a git checkout
// for the same reason. This script never prints a number.
import { existsSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { register } from 'node:module'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const DEFAULT_OUT = '/mnt/c/Users/natha/Downloads/n8-card.pdf'

/** A page is phone-screen shaped, 6:13 like 1080 x 2340 px; sizes below are CSS px (the PDF scales to the screen). */
export const PAGE = { width: 360, height: 780 }

/** E.164: a plus, a country code that does not start with 0, 8 to 15 digits in all. */
export const E164 = /^\+[1-9]\d{7,14}$/

/** The number in `value` (trimmed), '' when unset. Throws, without the value in the message, when it is not E.164. */
export function readPhone(name, value) {
  const phone = (value ?? '').trim()
  if (!phone) return ''
  if (!E164.test(phone)) throw new Error(`${name} is not a valid E.164 number (a plus sign, then 8 to 15 digits)`)
  return phone
}

/** The first folder at or above `path` that holds a `.git`, or null: the git checkout `path` would land in. */
export function gitCheckoutOf(path) {
  let dir = resolve(path)
  // Follow symlinks in the part that exists, so a link out of /tmp into the repo is caught.
  let tail = ''
  while (!existsSync(dir)) {
    tail = join(basename(dir), tail)
    dir = dirname(dir)
  }
  dir = join(realpathSync(dir), tail)
  for (;;) {
    if (existsSync(join(dir, '.git'))) return dir
    const parent = dirname(dir)
    if (parent === dir) return null
    dir = parent
  }
}

/** The absolute output path, refusing the repository (or any other git checkout) so the PDF can never be committed. */
export function resolveOut(out, root = ROOT) {
  const path = resolve(out)
  const inRoot = relative(root, path)
  if (inRoot === '' || (!inRoot.startsWith('..') && !inRoot.startsWith(sep))) throw new Error(`--out must be outside the repository (${root})`)
  const checkout = gitCheckoutOf(path)
  if (checkout) throw new Error(`--out must not be inside a git checkout (${checkout})`)
  if (!path.toLowerCase().endsWith('.pdf')) throw new Error('--out must end in .pdf')
  return path
}

/** The pages to make, in order. A contact page whose number is missing is left out, and `skipped` says so. */
export function planPages({ business = '', personal = '' }, openUrl) {
  const pages = [{ id: 'link', caption: 'Open my card', kind: 'link', text: openUrl }]
  const skipped = []
  if (business) pages.push({ id: 'business', caption: 'n8builds contact', kind: 'contact', phone: business })
  else skipped.push('business')
  if (personal) pages.push({ id: 'personal', caption: 'Personal contact', kind: 'contact', phone: personal })
  else skipped.push('personal')
  return { pages, skipped }
}

// The site's dark blue (--color-darkBlue), the code's ink; the mark's own proportions (public/brand/n8-mark.png).
const INK = '#050812'
const MARK_RATIO = 826 / 1086
// The holes for the n8 mark, in modules, as lib/card-link.ts. Odd, so they center on the code's middle module.
const LINK_HOLE = 9
const CONTACT_HOLE = 15

/** The code as inline SVG, drawn as the card app draws it (components/card/QrCode.tsx): rounded eyes and the mark in the hole. */
function qrMarkup(qr, markUri) {
  const eyes = qr.eyes
    .map(([x, y]) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.7" fill="none" stroke="${INK}" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.9" fill="${INK}"/>`)
    .join('')
  let logo = ''
  if (qr.hole) {
    const tile = qr.hole.size - 1
    const w = tile * 0.68
    const h = w * MARK_RATIO
    logo = `<rect x="${qr.hole.at + 0.5}" y="${qr.hole.at + 0.5}" width="${tile}" height="${tile}" rx="${tile * 0.24}" fill="${INK}"/><image href="${markUri}" x="${qr.hole.at + 0.5 + (tile - w) / 2}" y="${qr.hole.at + 0.5 + (tile - h) / 2}" width="${w}" height="${h}"/>`
  }
  return `<svg viewBox="0 0 ${qr.size} ${qr.size}" xmlns="http://www.w3.org/2000/svg" class="qr"><rect width="${qr.size}" height="${qr.size}" fill="#fff"/><path d="${qr.path}" fill="${INK}" shape-rendering="crispEdges"/>${eyes}${logo}</svg>`
}

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const CSS = `
@page { size: ${PAGE.width}px ${PAGE.height}px; margin: 0 }
* { box-sizing: border-box; margin: 0 }
html, body { width: ${PAGE.width}px; background: ${INK}; -webkit-print-color-adjust: exact; print-color-adjust: exact }
body { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; color: #f1f5f9 }
.page { position: relative; width: ${PAGE.width}px; height: ${PAGE.height}px; overflow: hidden; break-after: page; page-break-after: always;
  display: flex; flex-direction: column; align-items: center; justify-content: space-evenly; padding: 22px 0 28px;
  background: radial-gradient(120% 55% at 50% 0%, #0d2a44 0%, transparent 70%), radial-gradient(90% 45% at 50% 100%, #0b1d4a 0%, transparent 70%), ${INK} }
.page:last-child { break-after: auto; page-break-after: auto }
.brand { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; letter-spacing: -0.01em; color: #e2e8f0 }
.brand img { height: 20px; width: auto }
.who { display: flex; align-items: center; gap: 14px; width: 316px }
.ring { flex: none; width: 56px; height: 56px; border-radius: 50%; padding: 3px; background: conic-gradient(from 200deg, #67e8f9, #38bdf8, #2563eb, #67e8f9) }
.ring img { display: block; width: 100%; height: 100%; border-radius: 50%; border: 3px solid ${INK}; object-fit: cover }
.who h1 { font-size: 23px; font-weight: 800; line-height: 1; letter-spacing: -0.02em; color: #f8fafc }
.who p { margin-top: 6px; font-size: 13.5px; font-weight: 600; line-height: 1.3; color: #a5f3fc }
.frame { width: 330px; padding: 3px; border-radius: 28px; background: linear-gradient(135deg, #67e8f9, #38bdf8 50%, #2563eb); box-shadow: 0 0 36px -4px rgba(34, 211, 238, 0.6) }
.frame .inner { overflow: hidden; border-radius: 25px; background: #fff; line-height: 0 }
.qr { display: block; width: 100%; height: auto }
h2 { font-size: 21px; font-weight: 800; letter-spacing: -0.02em; color: #f8fafc; text-align: center }
`

/** One self-contained HTML document, one .page per code. `qrs` are the drawn codes, in the order of `pages`. */
export function pagesHtml({ pages, name, title, markUri, portraitUri, qrs }) {
  const body = pages
    .map(
      (page, i) => `<section class="page" data-page="${escapeHtml(page.id)}">
  <div class="brand"><img src="${markUri}" alt="">n8builds.dev</div>
  <div class="who"><div class="ring"><img src="${portraitUri}" alt=""></div><div><h1>${escapeHtml(name)}</h1><p>${escapeHtml(title)}</p></div></div>
  <div class="frame"><div class="inner">${qrs[i]}</div></div>
  <h2>${escapeHtml(page.caption)}</h2>
</section>`
    )
    .join('\n')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(name)} card</title><style>${CSS}</style></head><body>${body}</body></html>`
}

function parseArgs(argv) {
  const out = { out: DEFAULT_OUT }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') out.out = argv[++i] ?? ''
    else if (argv[i].startsWith('--out=')) out.out = argv[i].slice('--out='.length)
    else if (argv[i] === '--help' || argv[i] === '-h') out.help = true
    else throw new Error(`unknown argument: ${argv[i]}`)
  }
  if (out.out.startsWith('~/')) out.out = join(homedir(), out.out.slice(2))
  return out
}

/** Lets this plain .mjs import the site's TypeScript: Node strips the types, and this resolves the "@/" alias and the missing extensions. */
export function registerTsLoader() {
  const loader = `
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const ROOT = ${JSON.stringify(ROOT)}
export async function resolve(specifier, context, next) {
  if (specifier.startsWith('@/')) {
    const base = ROOT + '/' + specifier.slice(2)
    for (const candidate of [base, base + '.ts', base + '.tsx', base + '/index.ts']) {
      if (existsSync(candidate) && !candidate.endsWith('/')) {
        try { return await next(pathToFileURL(candidate).href, context) } catch {}
      }
    }
  }
  return next(specifier, context)
}
// The site's package.json has no "type", so say the .ts files are modules instead of letting Node guess (and warn).
export async function load(url, context, next) {
  if (url.endsWith('.ts') && !url.includes('/node_modules/')) return next(url, { ...context, format: 'module-typescript' })
  return next(url, context)
}`
  register(`data:text/javascript,${encodeURIComponent(loader)}`, import.meta.url)
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (args.help) {
    console.log('usage: pass-env run -- node scripts/card-pdf.mjs [--out <path outside the repository>]')
    return
  }
  const out = resolveOut(args.out)
  const business = readPhone('CARD_PHONE_BUSINESS', process.env.CARD_PHONE_BUSINESS)
  const personal = readPhone('CARD_PHONE_PERSONAL', process.env.CARD_PHONE_PERSONAL)
  console.log(`business number: ${business ? 'set' : 'not set'}`)
  console.log(`personal number: ${personal ? 'set' : 'not set'}`)

  registerTsLoader()
  const { CARD, buildVCard, cardUrl, fullName } = await import('../lib/card.ts')
  const { qrSvg } = await import('../lib/qr.ts')
  const { default: sharp } = await import('sharp')
  const { chromium } = await import('playwright')

  const { pages, skipped } = planPages({ business, personal }, cardUrl('pdf'))
  for (const id of skipped) console.log(`skipped: the ${id} contact page (CARD_PHONE_${id.toUpperCase()} is not set)`)

  // High error correction as on /card/show, so the n8 mark can sit in the middle and the code still scans.
  const qrs = pages.map((page) => (page.kind === 'link' ? qrSvg(page.text, { ecc: 'Q', hole: LINK_HOLE }) : qrSvg(buildVCard(CARD, { phone: page.phone }), { ecc: 'M', hole: CONTACT_HOLE })))

  // Small copies of the repo's own pictures, so the PDF stays light.
  const mark = await sharp(join(ROOT, 'public/brand/n8-mark.png')).resize({ width: 320 }).png().toBuffer()
  const portrait = await sharp(join(ROOT, 'public/hero/portrait.jpg')).resize(240, 240, { fit: 'cover', position: 'top' }).jpeg({ quality: 85 }).toBuffer()
  const markUri = `data:image/png;base64,${mark.toString('base64')}`
  const portraitUri = `data:image/jpeg;base64,${portrait.toString('base64')}`

  const html = pagesHtml({
    pages,
    name: fullName(CARD),
    title: CARD.title,
    markUri,
    portraitUri,
    qrs: qrs.map((qr) => qrMarkup(qr, markUri)),
  })

  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage()
    // Nothing is fetched: the HTML is self-contained, and any request would be a bug.
    await page.route('**/*', (route) => (route.request().url().startsWith('data:') ? route.continue() : route.abort()))
    await page.setContent(html, { waitUntil: 'load' })
    mkdirSync(dirname(out), { recursive: true })
    const pdf = await page.pdf({ width: `${PAGE.width}px`, height: `${PAGE.height}px`, printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 }, preferCSSPageSize: true })
    writeFileSync(out, pdf)
  } finally {
    await browser.close()
  }
  console.log(`wrote ${pages.length} page${pages.length === 1 ? '' : 's'}: ${out}`)
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch((error) => {
    console.error(`card-pdf: ${error.message}`)
    process.exit(1)
  })
}
