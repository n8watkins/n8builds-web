#!/usr/bin/env node
// The saved copies of X posts shown in blog posts (data/x-posts.json, public/x-posts/).
//
//   npm run x-post -- check
//     Lists the X posts that published blog posts use and that have no saved copy. Exits 1 if any.
//
//   npm run x-post -- add <post url> --avatar <file> [options]
//     Saves a post. The name, handle, text and date come from X's official oEmbed endpoint. That
//     endpoint has no pictures, so save those from the post in your own browser and pass the files.
//       --avatar <file>              the author's picture (required)
//       --verified blue|business     the check mark, when the account has one
//       --badge <file>               the small square company logo next to the name, if any
//       --photo <file> --alt <text>  a photo, with what it shows; repeat both for more
//       --poster <file> --alt <text> the still of a video, with [--duration 0:54] and
//                                    [--video https://video.twimg.com/....mp4] to let it autoplay
//       --text-only                  the post has pictures, but the blog post hides them
//
// It only reads public pages, with no login. See docs/SANITY.md, "X posts in a post".

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import sharp from 'sharp'
import { isCommentBlock, parseTweet } from '../lib/tweet.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DATA = join(ROOT, 'data/x-posts.json')
const USER_AGENT = 'n8builds.dev (blog X post card)'
const MAX_PICTURE = 1200 // The card is at most 550px wide.
const MAX_AVATAR = 96 // Shown at 40px.

// Wider than parseTweet: X also links a post by its author's long account number.
const STATUS = /^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/\w+\/status\/(\d+)/

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', mdash: '\u2014' }
const decode = (html) =>
  html.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (whole, hex, dec, name) => {
    if (hex || dec) return String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec))
    if (!(name in ENTITIES)) throw new Error(`Unknown entity ${whole} in X's answer`)
    return ENTITIES[name]
  })

/** A web address as X shows it in a post: no scheme or www, and the path cut after 15 characters. */
export function displayUrl(address) {
  const { host, pathname, search, hash } = new URL(address)
  const path = `${pathname}${search}${hash}`.replace(/^\/$/, '')
  return host.replace(/^www\./, '') + (path.length > 15 ? `${path.slice(0, 15)}\u2026` : path)
}

/**
 * X's oEmbed answer as a saved post, without its pictures. `resolve` turns a t.co address into the
 * real one. Throws on markup it does not know, so that a post is never saved with altered text.
 */
export async function fromOembed(answer, id, resolve) {
  const parts = /<blockquote[^>]*><p[^>]*>([\s\S]*?)<\/p>&mdash; [\s\S]*? \(@(\w+)\) <a [^>]*>([^<]+)<\/a><\/blockquote>/.exec(answer.html)
  if (!parts) throw new Error("X's oEmbed answer has a new shape: update fromOembed in scripts/x-post.mjs")
  const [, body, handle, day] = parts
  const date = new Date(`${day} UTC`)
  if (Number.isNaN(date.getTime())) throw new Error(`Unreadable date "${day}" in X's answer`)

  const text = []
  const push = (value, link = false) => {
    if (!value) return
    if (link) text.push({ link: value })
    else if (typeof text.at(-1) === 'string') text[text.length - 1] += value
    else text.push(value)
  }
  let hasMedia = false
  let quotes
  for (const piece of body.split(/(<a [^>]*>[^<]*<\/a>|<br>)/)) {
    const link = /^<a href="[^"]*"[^>]*>([^<]*)<\/a>$/.exec(piece)
    if (piece === '<br>') push('\n')
    else if (!link) {
      if (/<[a-z/]/i.test(piece)) throw new Error(`Unknown markup in X's answer: ${piece}`)
      push(decode(piece))
    } else if (link[1].startsWith('pic.')) hasMedia = true
    else if (/^https?:\/\/t\.co\//.test(link[1])) {
      const target = await resolve(link[1])
      const post = STATUS.exec(target)?.[1]
      // On X, neither the post's link to itself (a long post's "Show more") nor its quoted post is text.
      if (!post) push(displayUrl(target), true)
      else if (post !== id) quotes = post
    } else push(decode(link[1]), true)
  }
  if (typeof text.at(-1) === 'string') {
    const last = text.pop().trimEnd()
    if (last) text.push(last)
  }
  return {
    hasMedia,
    post: { handle, name: decode(answer.author_name), date: date.toISOString().slice(0, 10), text, ...(quotes ? { quotes } : {}) },
  }
}

/** The X posts that `blogPosts` need and `saved` lacks, as { slug, url, why }. */
export function missingCopies(blogPosts, saved) {
  const missing = []
  for (const { slug, blocks } of blogPosts) {
    for (const block of blocks ?? []) {
      const post = parseTweet(block.url)
      if (!post) continue
      const copy = saved[post.id]
      if (!copy) missing.push({ slug, url: post.url, why: 'no saved copy' })
      else if (copy.quotes && !saved[copy.quotes] && !block.hideQuote && !isCommentBlock(block)) {
        missing.push({ slug, url: `https://x.com/i/status/${copy.quotes}`, why: `quoted by ${post.url}: save it, or turn on "Hide the quoted post"` })
      }
    }
  }
  return missing
}

const readSaved = () => JSON.parse(readFileSync(DATA, 'utf8'))

const get = (url, init) => fetch(url, { ...init, headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(15_000) })

async function getOembed(url) {
  const res = await get(`https://publish.x.com/oembed?${new URLSearchParams({ url, omit_script: '1', dnt: 'true' })}`)
  if (!res.ok) throw new Error(`X answered ${res.status} for ${url}: the post is deleted or private, or X refused the request`)
  return res.json()
}

async function resolveShortLink(address) {
  const res = await get(address, { method: 'HEAD', redirect: 'manual' })
  const target = res.headers.get('location')
  if (!target) throw new Error(`${address} did not say where it leads (${res.status})`)
  return target
}

async function savePicture(from, id, name, size) {
  const image = `/x-posts/${id}/${name}.webp`
  mkdirSync(join(ROOT, 'public/x-posts', id), { recursive: true })
  const { width, height } = await sharp(from)
    .rotate()
    .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile(join(ROOT, 'public', image))
  return { image, width, height }
}

async function add(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      avatar: { type: 'string' },
      verified: { type: 'string' },
      badge: { type: 'string' },
      photo: { type: 'string', multiple: true, default: [] },
      poster: { type: 'string' },
      alt: { type: 'string', multiple: true, default: [] },
      duration: { type: 'string' },
      video: { type: 'string' },
      'text-only': { type: 'boolean', default: false },
    },
  })
  const link = parseTweet(positionals[0])
  if (!link) throw new Error('Give the address of one X post, like https://x.com/name/status/123')
  if (!values.avatar) throw new Error("--avatar <file> is required: save the author's picture from X in your browser")
  if (values.verified && !['blue', 'business'].includes(values.verified)) throw new Error('--verified is blue or business')
  if (values.poster && values.photo.length) throw new Error('Use --photo or --poster, not both')
  if ((values.video || values.duration) && !values.poster) throw new Error('--video and --duration go with --poster')
  if (values.video && !values.video.startsWith('https://video.twimg.com/')) {
    throw new Error('--video must be on https://video.twimg.com/, the only video host the site allows')
  }
  const pictures = values.poster ? [values.poster] : values.photo
  if (values.alt.length !== pictures.length) throw new Error('Give one --alt per picture, saying what it shows')

  const { post, hasMedia } = await fromOembed(await getOembed(link.url), link.id, resolveShortLink)
  if (hasMedia && !pictures.length && !values['text-only']) {
    throw new Error('This post has a photo or video. Save it in your browser and pass --photo or --poster with --alt, or pass --text-only')
  }

  const { image: avatar } = await savePicture(values.avatar, link.id, 'avatar', MAX_AVATAR)
  const badge = values.badge && (await savePicture(values.badge, link.id, 'badge', MAX_AVATAR)).image
  const media = []
  for (const [i, file] of pictures.entries()) {
    media.push({
      type: values.poster ? 'video' : 'photo',
      ...(await savePicture(file, link.id, String(i + 1), MAX_PICTURE)),
      alt: values.alt[i],
      ...(values.duration ? { duration: values.duration } : {}),
      ...(values.video ? { video: values.video } : {}),
    })
  }
  const { handle, name, date, text, quotes } = post
  const saved = readSaved()
  saved[link.id] = {
    handle,
    name,
    ...(values.verified ? { verified: values.verified } : {}),
    avatar,
    ...(badge ? { badge } : {}),
    date,
    text,
    ...(media.length ? { media } : {}),
    ...(quotes ? { quotes } : {}),
  }
  writeFileSync(DATA, `${JSON.stringify(saved, null, 2)}\n`)
  console.log(`Saved ${link.url}\n\n${text.map((t) => (typeof t === 'string' ? t : t.link)).join('')}\n`)
  if (quotes && !saved[quotes]) {
    console.log(`It quotes https://x.com/i/status/${quotes}, which is not saved. Save that too, or turn on "Hide the quoted post" in the Studio.`)
  }
  console.log('Compare it with the post on X, then commit data/x-posts.json and public/x-posts/.')
}

async function check() {
  const project = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'abgyc32w'
  const query = '*[_type == "post" && defined(slug.current)]{"slug": slug.current, "blocks": body[_type == "tweet"]{_type, url, variant, hideQuote}}'
  const res = await get(`https://${project}.api.sanity.io/v2024-07-01/data/query/production?${new URLSearchParams({ query })}`)
  if (!res.ok) throw new Error(`Sanity answered ${res.status}`)
  const { result } = await res.json()
  const missing = missingCopies(result, readSaved())
  for (const { slug, url, why } of missing) console.error(`/blog/${slug}: ${url} (${why})`)
  if (missing.length) {
    console.error('\nSave each one with: npm run x-post -- add <url> --avatar <file>')
    process.exitCode = 1
  } else {
    const used = result.flatMap((p) => p.blocks ?? []).length
    console.log(`All ${used} X posts in ${result.length} published blog posts have a saved copy.`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, ...rest] = process.argv.slice(2)
  try {
    if (command === 'add') await add(rest)
    else if (command === 'check') await check()
    else throw new Error('Usage: npm run x-post -- check | add <post url> --avatar <file> [options, see the top of this file]')
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
