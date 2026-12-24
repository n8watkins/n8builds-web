import { formatPostDate } from '@/lib/blog-utils'
import {
  COPY,
  FONT,
  MONO,
  NAVY,
  asPostEmail,
  asset,
  clip,
  column,
  esc,
  image,
  link,
  minutesLabel,
  paragraph,
  row,
  sanityImage,
  sections,
  table,
  title,
  type IssueContent,
  type PostEmail,
} from '@/lib/newsletter/issue'
import { SITE, postUrl } from '@/lib/newsletter/posts'
import { splitSentences } from '@/lib/newsletter/sentences'

/**
 * The third round of the per-post email (docs/DECISIONS.md "The per-post
 * email, third round"): the digest, clearer, in the blog's own navy and cyan,
 * with a light that runs along the wire under the newsletter's name.
 * Every new post is drafted with it (POST_EMAIL in lib/newsletter/posts.ts)
 * once its template is in Kit; previewed at /preview/newsletter-email-3.
 *
 * It keeps the rules at the top of lib/newsletter/issue.ts, and one more:
 * every background behind text is a plain color. A gradient there would stay
 * dark in the clients that turn dark emails light, under text they darkened.
 */

/** Every word in the email that is not the post's own. */
export const DIGEST_COPY = {
  button: 'Read the full post',
  tldr: 'TL;DR',
  learn: "What you'll learn",
  inThisPost: COPY.inThisPost,
  previous: 'Previous post:',
} as const

/** The moving line under the name, at its display size (drawn by scripts/gen-email-wire.mjs). */
export const WIRE = { moving: 'notions-wire.gif', still: 'notions-wire.png', width: 552, height: 20 } as const

export type DigestOptions = {
  /** Up to three plain lines on what the post teaches. Without them, the post's own sections. */
  lessons?: readonly string[]
  /** The line at rest instead of the GIF. */
  still?: boolean
}

const MAX_POINTS = 3
const t = NAVY

/** cyan-400 and blue-500: the site's gradient. The cyan is also the button. */
const CYAN = [0, 211, 242] as const
const BLUE = [43, 127, 255] as const
const hex = (rgb: readonly number[]) => `#${rgb.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`
const BRAND = hex(CYAN)

/** The blog's TL;DR box (components/blog/TldrBox.tsx) with its see-through colors worked out over the navy. */
const BOX = { fill: '#051622', line: '#04313f', text: '#e2e8f0' }

/**
 * The name in the site's cyan-to-blue fade, a color per letter: gradient text
 * needs background-clip, and a client that drops it would leave the name
 * invisible.
 */
function fadedName(text: string): string {
  const letters = [...text]
  return letters
    .map((letter, i) => {
      if (letter === ' ') return ' '
      const at = i / (letters.length - 1)
      return `<span style="color:${hex(CYAN.map((c, j) => c + (BLUE[j] - c) * at))};">${esc(letter)}</span>`
    })
    .join('')
}

/** The wire is decoration, so its alt text is empty. A client that knows <picture> shows it still to those who ask for less motion. */
function wire(still: boolean): string {
  const img = (file: string) => image(asset(file), '', WIRE.width, WIRE.height, t, `width:100%;max-width:${WIRE.width}px;height:${WIRE.height}px;`)
  if (still) return img(WIRE.still)
  return `<picture><source media="(prefers-reduced-motion: reduce)" srcset="${asset(WIRE.still)}">${img(WIRE.moving)}</picture>`
}

const header = (content: IssueContent, still: boolean) =>
  table(
    `<tr><td width="52" valign="middle" style="width:52px;">${link(SITE, image(asset('logo.png'), '', 40, 40, t, 'width:40px;height:40px;border-radius:10px;'), t.heading)}</td>` +
      `<td valign="middle" style="white-space:nowrap;">${link(`${SITE}/blog`, fadedName(COPY.name), BRAND, { style: 'font-size:22px;line-height:28px;font-weight:800;letter-spacing:-0.4px;' })}</td>` +
      `<td valign="middle" align="right"><span style="font-family:${MONO};font-size:13px;line-height:18px;color:${t.muted};">${formatPostDate(content.post.publishedAt)}</span></td></tr>` +
      `<tr><td colspan="3" style="padding:0;font-size:0;line-height:0;">${wire(still)}</td></tr>`
  )

/** Sanity writes a picture's size into its address: ...-1600x900.png. */
function pictureSize(url: string): { width: number; height: number } | null {
  const found = /-(\d+)x(\d+)\.\w+$/.exec(url)
  return found && Number(found[1]) > 0 && Number(found[2]) > 0 ? { width: Number(found[1]), height: Number(found[2]) } : null
}

/**
 * The cover from edge to edge, whole: a chart keeps the words at its sides.
 * One taller than it is wide would push the title off the screen, so it is
 * set inside a square on the card color.
 */
function cover(content: IssueContent): string {
  const { post } = content
  const size = post.coverUrl ? pictureSize(post.coverUrl) : null
  const tall = size !== null && size.height > size.width
  const src = sanityImage(post.coverUrl, tall ? `w=1200&h=1200&fit=fill&bg=${t.card.slice(1)}` : 'w=1200&fit=max')
  if (!src) return ''
  const height = tall ? 600 : size && Math.round((600 * size.height) / size.width)
  const picture = image(src, post.coverAlt || post.title, 600, height, t, 'width:100%;max-width:600px;height:auto;')
  return `<tr><td class="e-cover" bgcolor="${t.card}" style="background:${t.card};">${link(postUrl(post.slug), picture, t.muted, { style: 'display:block;' })}</td></tr>`
}

const SUMMARY_MAX = 340

/** The TL;DR, or the excerpt: three whole sentences at most, two when three run long. */
export function summary(content: IssueContent): { text: string; isTldr: boolean } | null {
  const tldr = content.tldr?.trim()
  const text = tldr || content.post.excerpt?.trim()
  if (!text) return null
  const sentences = splitSentences(text)
  const three = sentences.slice(0, 3).join(' ')
  return { text: three.length <= SUMMARY_MAX ? three : sentences.slice(0, 2).join(' '), isTldr: Boolean(tldr) }
}

const box = ({ text, isTldr }: { text: string; isTldr: boolean }) =>
  table(
    `<tr><td bgcolor="${BOX.fill}" style="background:${BOX.fill};border:1px solid ${BOX.line};border-left:3px solid ${BRAND};border-radius:12px;padding:16px 20px 18px;">` +
      (isTldr ? `<p style="margin:0 0 6px;font-family:${MONO};font-size:13px;line-height:20px;font-weight:700;letter-spacing:2px;color:${BRAND};">${DIGEST_COPY.tldr}</p>` : '') +
      paragraph(esc(text), { ...t, text: BOX.text }, '0') +
      '</td></tr>'
  )

/** Cyan with the navy on it. The cell carries the color and the padding for Outlook, as in issue.ts. */
const button = (href: string) =>
  table(
    `<tr><td class="e-btn" align="center" bgcolor="${BRAND}" style="background:${BRAND};border-radius:12px;mso-padding-alt:16px 32px;">` +
      `<a href="${esc(href)}" data-email-button style="display:inline-block;padding:16px 32px;font-family:${FONT};font-size:17px;line-height:22px;font-weight:700;color:${t.page};text-decoration:none;border:0;border-radius:12px;">${DIGEST_COPY.button}</a></td></tr>`,
    { width: 'auto' }
  )

type Points = { heading: string; items: { text: string; href?: string }[]; more: number }

function points(content: IssueContent, lessons: readonly string[] = []): Points | null {
  const given = lessons.map((l) => l.trim()).filter(Boolean)
  if (given.length > 0) return { heading: DIGEST_COPY.learn, items: given.slice(0, MAX_POINTS).map((text) => ({ text })), more: 0 }
  const all = sections(content.body)
  if (all.length < 2) return null
  const url = postUrl(content.post.slug)
  return {
    heading: DIGEST_COPY.inThisPost,
    items: all.slice(0, MAX_POINTS).map((h) => ({ text: clip(h.text, 120), href: `${url}#${h.id}` })),
    more: Math.max(0, all.length - MAX_POINTS),
  }
}

const moreLabel = (more: number) => `and ${more} more`

function pointList({ heading, items, more }: Points): string {
  const size = 'font-size:17px;line-height:26px;'
  const item = (mark: string, inner: string, color: string) =>
    `<tr><td width="22" valign="top" style="width:22px;padding:10px 0 0;font-family:${FONT};${size}color:${BRAND};">${mark}</td>` +
    `<td valign="top" style="padding:10px 0 0;font-family:${FONT};${size}color:${color};">${inner}</td></tr>`
  const rows = items.map((p) => item('&bull;', p.href ? link(p.href, esc(p.text), t.text, { style: size }) : esc(p.text), t.text))
  if (more > 0) rows.push(item('&nbsp;', moreLabel(more), t.muted))
  return `<h2 style="margin:0;font-family:${FONT};font-size:19px;line-height:26px;font-weight:700;color:${t.heading};">${esc(heading)}</h2>${table(rows.join('\n'))}`
}

/** A post's email in the third round's design, ready for Kit with digestTemplate (lib/newsletter/issueTemplate.ts). */
export function renderDigestEmail(content: IssueContent, { lessons, still = false }: DigestOptions = {}): PostEmail {
  const { post, earlier } = content
  const minutes = minutesLabel(content)
  const short = summary(content)
  const list = points(content, lessons)
  const rows = [
    row(header(content, still), '24px 24px 14px'),
    cover(content),
    row(
      title(post, t, 28, 34) + (minutes ? `<p style="margin:10px 0 0;font-family:${FONT};font-size:15px;line-height:22px;color:${t.muted};">${minutes}</p>` : ''),
      '26px 24px 0'
    ),
    short ? row(box(short), '20px 24px 0') : '',
    row(button(postUrl(post.slug)), '24px 24px 0'),
    list ? row(pointList(list), '36px 24px 0') : '',
    earlier
      ? row(
          `<p style="margin:0;border-top:1px solid ${t.line};padding:18px 0 0;font-family:${FONT};font-size:15px;line-height:23px;color:${t.muted};">${DIGEST_COPY.previous} ` +
            `${link(postUrl(earlier.slug), esc(earlier.title), t.accent, { underline: true, style: 'font-size:15px;line-height:23px;' })}</p>`,
          '36px 24px 0'
        )
      : '',
    row('&nbsp;', '0', 'height:20px;font-size:0;line-height:20px;'),
  ]
  return asPostEmail(content, column(t, rows.filter(Boolean).join('\n')), short?.text ?? '')
}

/**
 * The same email as plain text. Kit's API has no field for it (Kit makes the
 * text part itself), so nothing sends this yet.
 */
export function digestText(content: IssueContent, { lessons }: DigestOptions = {}): string {
  const { post, earlier } = content
  const short = summary(content)
  const list = points(content, lessons)
  return [
    `${COPY.name}, ${formatPostDate(post.publishedAt)}`,
    [post.title, minutesLabel(content)].filter(Boolean).join('\n'),
    short && (short.isTldr ? `${DIGEST_COPY.tldr}: ${short.text}` : short.text),
    `${DIGEST_COPY.button}:\n${postUrl(post.slug)}`,
    list && [list.heading, ...list.items.map((p) => `- ${p.text}`), ...(list.more > 0 ? [`  ${moreLabel(list.more)}`] : [])].join('\n'),
    earlier && `${DIGEST_COPY.previous} ${earlier.title}\n${postUrl(earlier.slug)}`,
  ]
    .filter(Boolean)
    .join('\n\n')
    .replace(/\{(?=[{%])/g, '{ ')
}
