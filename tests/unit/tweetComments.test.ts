import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@sentry/nextjs', () => ({ captureMessage: vi.fn() }))

import { PortableTextRenderer } from '@/components/blog/portable-text'
import { groupTweetComments, isCommentBlock } from '@/lib/tweet'

const LEVELS = 'https://x.com/levelsio/status/2125508105262043195'
const AAKASH = 'https://x.com/aakashgupta/status/2125580011214393800'
const BLENDI = 'https://x.com/BlendiByl/status/2121594536153718972'
const block = (url: string, extra = {}) => ({ _type: 'tweet', _key: url, url, variant: 'comment', caption: 'A caption', ...extra })
const render = (...value: object[]) => renderToStaticMarkup(createElement(PortableTextRenderer, { value }))

describe('tweet comment variant', () => {
  it('shows the two comments of the Claude Artifacts post from their saved copies, as one joined thread', () => {
    const out = render(block(LEVELS), block(AAKASH))
    expect(out).toContain('Comments from X')
    expect(out).toContain('I told you they will eat everything')
    expect(out).toContain('Aakash Gupta')
    // X's public data cuts this long post off: it ends with an ellipsis, not as a finished sentence.
    expect(out).toContain('It came back as a desktop app with a spinning…</p>')
    expect(out).toContain('Verified account')
    expect(out.match(/<section/g)).toHaveLength(1)
    expect(out.match(/<article/g)).toHaveLength(2)
    // One line under the first avatar, one stub above the second.
    expect(out.match(/w-0\.5/g)).toHaveLength(2)
    // One X mark per comment, plus one in the thread label.
    expect(out.match(/M18\.244 2\.25/g)).toHaveLength(3)
    for (const url of [LEVELS, AAKASH]) expect(out).toContain(`href="${url}" target="_blank" rel="noopener noreferrer"`)
    expect(out).toContain('(opens in a new tab)')
  })

  it('has no quoted post, media, date row, caption or counts', () => {
    const out = render(block(BLENDI, { autoplay: true }))
    expect(out).toContain('wizard sandbox game')
    expect(out).not.toMatch(/<video|<figcaption|A caption|Nov 14|Quotes another|replies|likes/)
  })

  it('keeps an unsaved comment as a row in the thread that links to it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const out = render(block(LEVELS), block('https://x.com/maker/status/77'))
    expect(out.match(/<section/g)).toHaveLength(1)
    expect(out).toContain('@maker on X')
    expect(out).toContain('Read the comment on X')
    expect(out).toContain('href="https://x.com/maker/status/77"')
  })

  it('leaves a card block as a card, and renders nothing for an unusable URL', () => {
    expect(render(block(LEVELS), block(BLENDI, { variant: 'card', hideQuote: true })).match(/<figure/g)).toHaveLength(1)
    expect(render(block('https://example.com/x'))).toBe('')
  })
})

describe('groupTweetComments', () => {
  const url = (n: number) => `https://x.com/a/status/${n}`
  const comment = (n: number) => ({ _type: 'tweet', _key: `c${n}`, url: url(n), variant: 'comment' })
  const card = (n: number) => ({ _type: 'tweet', _key: `k${n}`, url: url(n) })
  const video = { _type: 'youtube', _key: 'v', url: 'https://youtu.be/vBDP--QD_Og' }

  it('folds consecutive comments into one thread, in order', () => {
    expect(groupTweetComments([video, comment(1), comment(2)])).toEqual([
      video,
      {
        _type: 'tweetThread',
        _key: 'thread-c1',
        posts: [
          { id: '1', url: url(1) },
          { id: '2', url: url(2) },
        ],
      },
    ])
  })

  it('starts a new thread after another block, and leaves cards alone', () => {
    const out = groupTweetComments([comment(1), card(2), comment(3), comment(4)])
    expect(out.map((b) => b._type)).toEqual(['tweetThread', 'tweet', 'tweetThread'])
    expect((out[2] as { posts: unknown[] }).posts).toHaveLength(2)
    expect(out[1]).toEqual(card(2))
  })

  it('drops a comment with an unusable URL without breaking the run', () => {
    const bad = { _type: 'tweet', _key: 'bad', url: 'https://example.com/x', variant: 'comment' }
    const out = groupTweetComments([comment(1), bad, comment(2)])
    expect(out).toHaveLength(1)
    expect((out[0] as { posts: unknown[] }).posts).toHaveLength(2)
  })

  it('treats a missing or unknown variant as a card', () => {
    expect(isCommentBlock(card(1))).toBe(false)
    expect(isCommentBlock({ ...card(1), variant: 'card' })).toBe(false)
    expect(isCommentBlock({ ...card(1), variant: 'comment' })).toBe(true)
  })
})
