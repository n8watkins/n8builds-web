import { buildToc } from '@/lib/blog-toc'
import { formatPostDate } from '@/lib/blog-utils'
import { SITE, POST_FIELDS, postUrl, sanityQuery, type NewsletterPost } from '@/lib/newsletter/posts'
import { postReadingMinutes } from '@/lib/readingTime'

/**
 * The redesigned per-post email (docs/DECISIONS.md "The per-post email,
 * redesigned"): three designs of the same post. Their preview gave way to
 * round three's (digestEmail.ts). None is sent while POST_EMAIL in
 * lib/newsletter/posts.ts is 'plain'.
 *
 *   issue   a designed issue in the site's navy: masthead, cover, the post's
 *           own opening, the button, what is in the post.
 *   letter  a letter on white: Nathan's picture and name, then the first few
 *           paragraphs of the post as he wrote them.
 *   digest  a short card: the post's TL;DR (or excerpt), what's inside, the
 *           button, and the post before it.
 *
 * Everything but the few words in COPY comes from the post in Sanity.
 *
 * Email HTML rules this file keeps:
 * - Tables and inline styles only, and it reads right with no stylesheet at
 *   all: the `e-` classes only add dark colors and a smaller phone title,
 *   from the style block in Kit's template (lib/newsletter/issueTemplate.ts).
 * - Kit's stock templates style bare tags (`* { font-family: Georgia }`, `a`
 *   dotted underlines, `div` padding), so every element that holds text names
 *   its own font, every link its own border, and there are no divs.
 * - Images only from Sanity's CDN or this site's public/email, each with alt
 *   text styled to read well when images are blocked.
 */

export const ISSUE_DESIGNS = ['issue', 'letter', 'digest'] as const
export type IssueDesign = (typeof ISSUE_DESIGNS)[number]

/** Every word in the emails that is not the post's own. */
export const COPY = {
  name: "N8's Notions",
  author: 'Nathan "n8" Watkins',
  inThisPost: 'In this post',
  whatsInside: "What's inside",
  earlier: 'Earlier',
  buttons: { issue: 'Read the full post', letter: 'Keep reading', digest: 'Read the post' },
  reply: 'Got a take on this one? Hit reply, it comes straight to me.',
  ps: 'P.S. The one before this, if you missed it:',
} as const

type Span = { _type?: string; text?: string; marks?: string[] }
type MarkDef = { _key?: string; _type?: string; href?: string }
export type BodyBlock = { _type?: string; style?: string; listItem?: string; children?: Span[]; markDefs?: MarkDef[] }

/** A post with what the emails show from its body. */
export type IssueContent = {
  post: NewsletterPost
  tldr?: string | null
  body: BodyBlock[]
  /** The post published just before it. */
  earlier: NewsletterPost | null
}

export type PostEmail = {
  subject: string
  content: string
  description: string
  previewText: string
  thumbnailUrl: string | null
  thumbnailAlt: string | null
}

// ---------------------------------------------------------------------------
// Reading the post
// ---------------------------------------------------------------------------

const CONTENT_QUERY = `*[_id == $id]{
  tldr,
  "body": body[]{ _type, style, listItem, children[]{ _type, text, marks }, markDefs[]{ _key, _type, href } },
  "earlier": *[_type == "post" && defined(slug.current) && dateTime(publishedAt) < dateTime(^.publishedAt)]
    | order(publishedAt desc)[0]${POST_FIELDS}
}`

/** The post's body, TL;DR and the post before it, published documents only. */
export async function sanityIssueContent(post: NewsletterPost, f?: typeof globalThis.fetch): Promise<IssueContent> {
  const [found] = await sanityQuery<{ tldr?: string | null; body?: BodyBlock[] | null; earlier?: NewsletterPost | null }>(
    f ?? ((input, init) => globalThis.fetch(input, init)),
    CONTENT_QUERY,
    { id: post._id }
  )
  if (!found) throw new Error('sanity query: post not found')
  return { post, tldr: found.tldr, body: found.body ?? [], earlier: found.earlier ?? null }
}

const plainText = (block: BodyBlock) =>
  (block.children ?? [])
    .map((c) => (typeof c?.text === 'string' ? c.text : ''))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length

/**
 * The post's opening: whole paragraphs and list items up to the first
 * heading, never cut mid-sentence, until there are `min` words; one that
 * would pass `max` is left for the post. Pictures are skipped; a video or an
 * X post ends it, since what follows usually talks about it. Empty when the
 * post opens some other way or with one enormous paragraph.
 */
export function opening(body: readonly BodyBlock[], { min, max }: { min: number; max: number }): BodyBlock[] {
  const taken: BodyBlock[] = []
  let words = 0
  for (const block of body) {
    if (block?._type === 'image') continue
    if (block?._type !== 'block' || (block.style ?? 'normal') !== 'normal') break
    const text = plainText(block)
    if (!text) continue
    const n = wordCount(text)
    if (words + n > max) break
    taken.push(block)
    words += n
    if (words >= min) break
  }
  // "Three of them are open source:" with nothing after it promises a list that isn't there.
  while (taken.length > 0 && !taken.at(-1)!.listItem && plainText(taken.at(-1)!).endsWith(':')) taken.pop()
  return taken
}

/** The post's own sections (h2), each with its anchor on the page. The Sources list is not a reason to read. */
export const sections = (body: readonly BodyBlock[]) => buildToc(body).filter((h) => h.level === 2 && !/^(sources|references)$/i.test(h.text))

const PREVIEW_MAX = 140

/** Cut at the end of a clause when one is near, else at a word, with an ellipsis. */
export function clip(text: string, max: number): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  const clause = Math.max(cut.lastIndexOf(', '), cut.lastIndexOf('; '), cut.lastIndexOf('. '))
  const space = cut.lastIndexOf(' ')
  const end = clause > max * 0.6 ? clause : space > max / 2 ? space : cut.length
  return `${cut.slice(0, end).replace(/[\s,;:.]+$/, '')}…`
}

const comparable = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/**
 * The gray line after the subject in an inbox: the excerpt, less any
 * sentence the email already opens with (`visible`). When nothing useful is
 * left, what's in the post.
 */
export function previewLine(content: IssueContent, visible: string): string {
  const seen = comparable(visible)
  const rest = (content.post.excerpt ?? '')
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s && !seen.includes(comparable(s)))
    .join(' ')
  const minutes = postReadingMinutes({ body: content.body })
  const time = minutes && content.body.length > 0 ? ` ${minutes} min read.` : ''
  const heads = sections(content.body).map((h) => h.text)
  const base = rest.length >= 40 ? rest : heads.length > 0 ? `Inside: ${heads.slice(0, 4).join(' · ')}.` : rest || `A new post on ${COPY.name}.`
  return base.length + time.length <= PREVIEW_MAX ? `${base}${time}` : clip(base, PREVIEW_MAX)
}

// ---------------------------------------------------------------------------
// HTML pieces
// ---------------------------------------------------------------------------

/** Text for HTML. Braces too: Kit runs Liquid over the body, so a post that writes {{ this }} must not reach it. */
export const esc = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\{/g, '&#123;')
    .replace(/\}/g, '&#125;')

export const FONT = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
export const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace"

export type Theme = {
  page: string
  card: string
  line: string
  heading: string
  text: string
  muted: string
  accent: string
}

/** The site's navy (docs/design/tokens.json), used as is in light and dark. */
export const NAVY: Theme = {
  page: '#050812',
  card: '#0b1322',
  line: '#1f2c44',
  heading: '#f8fafc',
  text: '#cad5e2',
  muted: '#90a1b9',
  accent: '#53eafd',
}
const LIGHT: Theme = {
  page: '#ffffff',
  card: '#ffffff',
  line: '#dfe5ee',
  heading: '#0b1220',
  text: '#2b3a50',
  muted: '#56657b',
  accent: '#0b57c9',
}
export const THEMES: Record<IssueDesign, Theme> = { issue: NAVY, letter: LIGHT, digest: { ...LIGHT, page: '#e9eef5' } }

/** blue-600: white on it is 5.2:1, on the navy and on white alike. */
const BUTTON = '#155dfc'

/** cyan-400, the light end of the site's gradient. */
export const BAR = '#00d3f2'

export const table = (rows: string, { width = '100%', style = '', attrs = '' } = {}) =>
  `<table role="presentation" width="${width}" cellspacing="0" cellpadding="0" border="0"${attrs} style="border-collapse:separate;${style}">${rows}</table>`

/** A row with one cell. */
export const row = (inner: string, padding: string, extra = '') => `<tr><td style="padding:${padding};${extra}">${inner}</td></tr>`

export const type = (size: number, line: number, color: string, extra = '') => `font-family:${FONT};font-size:${size}px;line-height:${line}px;color:${color};${extra}`

export const link = (href: string, inner: string, color: string, { underline = false, cls = '', style = '' } = {}) =>
  `<a href="${esc(href)}"${cls ? ` class="${cls}"` : ''} style="font-family:${FONT};color:${color};text-decoration:${underline ? 'underline' : 'none'};border-bottom:0;${style}">${inner}</a>`

export const label = (text: string, t: Theme, style = '') =>
  `<span class="e-m" style="font-family:${MONO};font-size:13px;line-height:20px;color:${t.muted};${style}">${esc(text)}</span>`

/** The section titles inside an email ("In this post"): the only h2s in it. */
export const subhead = (text: string, t: Theme, margin = '0 0 6px') =>
  `<h2 class="e-h" style="margin:${margin};${type(16, 24, t.heading, 'font-weight:700;')}">${esc(text)}</h2>`

/**
 * One solid button. The cell carries the color and, for Outlook's Word
 * engine (which ignores padding on a link), the padding too.
 */
const button = (href: string, text: string) =>
  table(
    `<tr><td align="center" bgcolor="${BUTTON}" style="background:${BUTTON};border-radius:12px;mso-padding-alt:15px 30px;">` +
      `<a href="${esc(href)}" data-email-button style="display:inline-block;padding:15px 30px;font-family:${FONT};font-size:17px;line-height:22px;font-weight:700;color:#ffffff;text-decoration:none;border:0;border-radius:12px;">${esc(text)}</a></td></tr>`,
    { width: 'auto' }
  )

export const image = (src: string, alt: string, width: number, height: number | null, t: Theme, style: string) =>
  `<img src="${esc(src)}" alt="${esc(alt)}" width="${width}"${height ? ` height="${height}"` : ''} style="display:block;border:0;margin:0;font-family:${FONT};font-size:14px;line-height:20px;color:${t.muted};${style}">`

export const sanityImage = (url: string | null | undefined, params: string) => (url && /^https:\/\/cdn\.sanity\.io\/[^\s?#]+$/.test(url) ? `${url}?${params}&fm=jpg&q=80` : null)

export const asset = (file: string) => `${SITE}/email/${file}`

export const minutesLabel = (content: IssueContent) => (content.body.length > 0 ? `${postReadingMinutes({ body: content.body })} min read` : null)

/** Only web links; one inside the site is made absolute. */
function safeHref(href: string | undefined): string | null {
  if (!href) return null
  if (/^\/(?!\/)/.test(href)) return `${SITE}${href}`
  return /^https?:\/\//i.test(href) ? href : null
}

/** A paragraph's text with its bold, italics, code and links. */
function spans(block: BodyBlock, t: Theme): string {
  const links = new Map((block.markDefs ?? []).filter((m) => m?._type === 'link' && m._key).map((m) => [m._key!, safeHref(m.href)]))
  return (block.children ?? [])
    .filter((c) => typeof c?.text === 'string')
    .map((c) => {
      let html = esc(c.text!).replace(/\n/g, '<br>')
      const marks = c.marks ?? []
      if (marks.includes('code')) html = `<code style="font-family:${MONO};font-size:15px;">${html}</code>`
      if (marks.includes('em')) html = `<em style="font-family:${FONT};">${html}</em>`
      const href = marks.map((m) => links.get(m)).find(Boolean)
      // Bold text in a link keeps the link's color.
      if (marks.includes('strong'))
        html = href ? `<strong style="font-family:${FONT};font-weight:700;">${html}</strong>` : `<strong class="e-h" style="font-family:${FONT};font-weight:700;color:${t.heading};">${html}</strong>`
      return href ? link(href, html, t.accent, { underline: true, cls: 'e-a' }) : html
    })
    .join('')
}

export const paragraph = (html: string, t: Theme, margin = '0 0 18px') => `<p class="e-t" style="margin:${margin};${type(17, 28, t.text)}">${html}</p>`

/** Paragraphs and list items; a list is a table, since Outlook places real bullets badly. */
function prose(blocks: readonly BodyBlock[], t: Theme): string {
  return blocks
    .map((b) =>
      b.listItem
        ? table(
            `<tr><td valign="top" class="e-a" width="20" style="width:20px;${type(17, 28, t.accent)}">&bull;</td><td class="e-t" style="padding:0 0 12px;${type(17, 28, t.text)}">${spans(b, t)}</td></tr>`
          )
        : paragraph(spans(b, t), t)
    )
    .join('\n')
}

/** The post's opening, or its excerpt when it has none to show. */
const lead = (content: IssueContent, blocks: readonly BodyBlock[], t: Theme) => {
  if (blocks.length > 0) return { html: prose(blocks, t), text: blocks.map(plainText).join(' ') }
  const text = content.post.excerpt?.trim() ?? ''
  return { html: text ? paragraph(esc(text), t) : '', text }
}

/** The post's sections, numbered, each a link to its place on the page. */
function sectionList(content: IssueContent, t: Theme, max: number): string {
  const all = sections(content.body)
  if (all.length < 2) return ''
  // Never "and 1 more": that line takes the room of the section it hides.
  const shown = all.length <= max + 1 ? all : all.slice(0, max)
  const url = postUrl(content.post.slug)
  const cell = (first: boolean) => `border-top:${first ? '0' : `1px solid ${t.line}`};`
  const rows = shown.map(
    (h, i) =>
      `<tr><td valign="top" width="34" class="e-l e-a" style="width:34px;padding:11px 0;${cell(i === 0)}font-family:${MONO};font-size:13px;line-height:24px;color:${t.accent};">${String(i + 1).padStart(2, '0')}</td>` +
      `<td valign="top" class="e-l" style="padding:11px 0;${cell(i === 0)}">${link(`${url}#${h.id}`, esc(clip(h.text, 120)), t.heading, { cls: 'e-h', style: 'font-size:16px;line-height:24px;font-weight:500;' })}</td></tr>`
  )
  if (shown.length < all.length)
    rows.push(`<tr><td class="e-l" style="${cell(false)}font-size:0;line-height:0;">&nbsp;</td><td class="e-l" style="padding:11px 0;${cell(false)}">${label(`and ${all.length - shown.length} more`, t)}</td></tr>`)
  return table(rows.join('\n'))
}

/** The full-width background, and in it one column 600px at most (Outlook needs the width as an attribute). */
export const column = (t: Theme, rows: string, padding = '0') =>
  table(
    `<tr><td align="center" class="e-page" bgcolor="${t.page}" style="padding:${padding};background:${t.page};">` +
      `<!--[if mso]><table role="presentation" width="600" align="center" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->\n` +
      table(rows, { style: 'max-width:600px;margin:0 auto;text-align:left;', attrs: ' align="center"' }) +
      `\n<!--[if mso]></td></tr></table><![endif]--></td></tr>`
  )

export const title = (post: NewsletterPost, t: Theme, size: number, line: number) =>
  `<h1 class="e-title" style="margin:0;${type(size, line, t.heading, 'font-weight:800;letter-spacing:-0.6px;')}">${link(postUrl(post.slug), esc(post.title), t.heading, { cls: 'e-h' })}</h1>`

/** The mark, the newsletter's name and the date. */
const masthead = (content: IssueContent, t: Theme) =>
  table(
    `<tr><td width="46" valign="middle" style="width:46px;">${link(SITE, image(asset('logo.png'), '', 36, 36, t, 'width:36px;height:36px;border-radius:9px;'), t.heading)}</td>` +
      `<td valign="middle">${link(`${SITE}/blog`, esc(COPY.name), t.heading, { style: 'font-size:18px;line-height:24px;font-weight:800;letter-spacing:-0.2px;' })}</td>` +
      `<td valign="middle" align="right"><span style="font-family:${MONO};font-size:13px;line-height:20px;color:${t.muted};">${formatPostDate(content.post.publishedAt)}</span></td></tr>`
  )

const portrait = (t: Theme, size: number) => image(asset('nathan.jpg'), '', size, size, t, `width:${size}px;height:${size}px;border-radius:${size / 2}px;`)

// ---------------------------------------------------------------------------
// The three designs
// ---------------------------------------------------------------------------

type Rendered = { html: string; visible: string }

function issue(content: IssueContent): Rendered {
  const t = NAVY
  const { post } = content
  const url = postUrl(post.slug)
  const cover = sanityImage(post.coverUrl, 'w=1200&fit=max')
  const open = lead(content, opening(content.body, { min: 45, max: 130 }), t)
  const list = sectionList(content, t, 6)
  const minutes = minutesLabel(content)
  const rows = [
    row(masthead(content, t), '24px 24px 22px'),
    ...(cover
      ? [
          `<tr><td style="padding:0 24px;">${table(
            `<tr><td bgcolor="${t.card}" style="background:${t.card};border-radius:14px;">${link(url, image(cover, post.coverAlt || post.title, 552, null, t, 'width:100%;max-width:552px;height:auto;border-radius:14px;'), t.muted)}</td></tr>`
          )}</td></tr>`,
        ]
      : []),
    row(
      (minutes ? `<p style="margin:0 0 10px;font-family:${MONO};font-size:13px;line-height:20px;color:${t.accent};">${minutes}</p>` : '') + title(post, t, 32, 39),
      cover ? '26px 24px 0' : '10px 24px 0'
    ),
    row(open.html, '18px 24px 0'),
    row(button(url, COPY.buttons.issue), '8px 24px 0'),
    ...(list
      ? [
          `<tr><td style="padding:36px 24px 0;">${table(
            `<tr><td bgcolor="${t.card}" style="background:${t.card};border:1px solid ${t.line};border-radius:16px;padding:20px 22px 10px;">${subhead(COPY.inThisPost, t)}${list}</td></tr>`
          )}</td></tr>`,
        ]
      : []),
    row(
      table(
        `<tr><td width="62" valign="middle" style="width:62px;">${portrait(t, 48)}</td>` +
          `<td valign="middle"><p style="margin:0;${type(16, 23, t.heading, 'font-weight:700;')}">${esc(COPY.author)}</p><p style="margin:2px 0 0;${type(15, 22, t.muted)}">${esc(COPY.reply)}</p></td></tr>`
      ),
      '32px 24px 30px'
    ),
  ]
  // The cyan edge the site's other emails carry on their card, here across the whole window.
  const edge = table(row('&nbsp;', '0', `height:3px;font-size:0;line-height:3px;background:${BAR};background-image:linear-gradient(90deg,${BAR},${BUTTON});`))
  return { html: `${edge}\n${column(t, rows.join('\n'))}`, visible: open.text }
}

function letter(content: IssueContent): Rendered {
  const t = LIGHT
  const { post, earlier } = content
  const open = lead(content, opening(content.body, { min: 200, max: 290 }), t)
  const minutes = minutesLabel(content)
  const rows = [
    row(
      table(
        `<tr><td width="60" valign="middle" style="width:60px;">${portrait(t, 46)}</td>` +
          `<td valign="middle"><p class="e-h" style="margin:0;${type(16, 22, t.heading, 'font-weight:700;')}">${esc(COPY.author)}</p>` +
          `<p class="e-m" style="margin:1px 0 0;${type(14, 20, t.muted)}">${[COPY.name, formatPostDate(post.publishedAt), minutes].filter((s): s is string => Boolean(s)).map(esc).join(' &middot; ')}</p></td></tr>`
      ),
      '30px 24px 28px'
    ),
    row(title(post, t, 28, 35), '0 24px 18px'),
    row(open.html, '0 24px 0'),
    row(button(postUrl(post.slug), COPY.buttons.letter), '8px 24px 0'),
    row(
      paragraph(esc(COPY.reply), t, '0 0 18px') +
        paragraph('<strong class="e-h" style="font-family:' + FONT + ';font-weight:700;color:' + t.heading + ';">Nathan</strong>', t, '0') +
        (earlier ? paragraph(`${esc(COPY.ps)} ${link(postUrl(earlier.slug), esc(earlier.title), t.accent, { underline: true, cls: 'e-a' })}`, t, '22px 0 0') : ''),
      '30px 24px 34px'
    ),
  ]
  return { html: column(t, rows.join('\n')), visible: open.text }
}

/** A title beside a small picture, for the digest. */
function digestRow(post: NewsletterPost, t: Theme, { heading, meta }: { heading: string; meta: string }): string {
  // Never cropped: some covers are charts with words in them.
  const thumb = sanityImage(post.coverUrl, 'w=264&fit=max')
  return table(
    `<tr><td valign="top">${heading}<p style="margin:8px 0 0;font-size:13px;line-height:20px;">${label(meta, t)}</p></td>` +
      (thumb
        ? `<td class="e-thumb" width="96" valign="top" style="width:96px;padding:4px 0 0 14px;">${link(postUrl(post.slug), image(thumb, '', 96, null, t, 'width:100%;max-width:140px;height:auto;border-radius:8px;'), t.muted)}</td>`
        : '') +
      '</tr>'
  )
}

function digest(content: IssueContent): Rendered {
  const t = THEMES.digest
  const { post, earlier } = content
  const url = postUrl(post.slug)
  const summary = content.tldr?.trim() || post.excerpt?.trim() || ''
  const list = sectionList(content, t, 4)
  const minutes = minutesLabel(content)
  const rows = [
    `<tr><td class="e-band" bgcolor="${NAVY.page}" style="background:${NAVY.page};border-radius:16px 16px 0 0;padding:18px 24px;">${masthead(content, NAVY)}</td></tr>`,
    `<tr><td class="e-card" bgcolor="${t.card}" style="background:${t.card};border-radius:0 0 16px 16px;padding:26px 24px 26px;">` +
      digestRow(post, t, { heading: title(post, t, 24, 31), meta: minutes ?? formatPostDate(post.publishedAt) }) +
      (summary ? paragraph(esc(summary), t, '18px 0 0') : '') +
      (list ? `${subhead(COPY.whatsInside, t, '24px 0 2px')}${list}` : '') +
      table(row(button(url, COPY.buttons.digest), '20px 0 0')) +
      '</td></tr>',
    ...(earlier
      ? [
          row('&nbsp;', '0', 'height:14px;font-size:0;line-height:14px;'),
          `<tr><td class="e-card" bgcolor="${t.card}" style="background:${t.card};border-radius:16px;padding:20px 24px 22px;">` +
            digestRow(earlier, t, {
              heading: `<p style="margin:0;${type(17, 24, t.heading, 'font-weight:700;')}">${link(postUrl(earlier.slug), esc(earlier.title), t.heading, { cls: 'e-h' })}</p>`,
              meta: `${COPY.earlier}, ${formatPostDate(earlier.publishedAt)}`,
            }) +
            '</td></tr>',
        ]
      : []),
  ]
  return { html: column(t, rows.join('\n'), '20px 12px 6px'), visible: summary }
}

const RENDER: Record<IssueDesign, (content: IssueContent) => Rendered> = { issue, letter, digest }

/** A post's email in one of the designs: the same shape as renderPostEmail, ready for Kit. */
export function renderIssueEmail(content: IssueContent, design: IssueDesign): PostEmail {
  const { html, visible } = RENDER[design](content)
  return asPostEmail(content, html, visible)
}

/** A design's HTML with everything Kit needs beside it. `visible` is the text the email opens with. */
export function asPostEmail(content: IssueContent, html: string, visible: string): PostEmail {
  const { post } = content
  const cover = sanityImage(post.coverUrl, 'w=1200&h=630&fit=crop')
  return {
    // Kit runs Liquid over the subject too; a title has no HTML to escape into, so the pair is split.
    subject: post.title.replace(/\{(?=[{%])/g, '{ '),
    content: html,
    previewText: previewLine(content, visible).replace(/\{(?=[{%])/g, '{ '),
    description: `N8's Notions post: ${post.slug} (${post._id})`,
    thumbnailUrl: cover,
    thumbnailAlt: cover ? post.coverAlt || post.title : null,
  }
}
