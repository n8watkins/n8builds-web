import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const getTweet = vi.hoisted(() => vi.fn())
vi.mock('react-tweet/api', () => ({ getTweet }))

import { PortableTextRenderer } from '@/components/blog/portable-text'
import { TweetCard, TweetThread } from '@/components/blog/tweet-card'
import { groupTweetComments, isCommentBlock } from '@/lib/tweet'
import { isTruncated, tweetSegments } from '@/lib/tweet-text'

const ID = '2125508105262043195'
const URL_ = `https://x.com/levelsio/status/${ID}`
const OTHER = '2125580011214393800'

const user = (name: string, screen_name: string) => ({
  id_str: '1',
  name,
  screen_name,
  profile_image_url_https: `https://pbs.twimg.com/profile_images/1/${screen_name}_normal.jpg`,
  profile_image_shape: 'Circle',
  verified: false,
  is_blue_verified: true,
})
const photo = {
  type: 'photo',
  media_url_https: 'https://pbs.twimg.com/media/photo.jpg',
  original_info: { width: 1200, height: 800 },
  ext_alt_text: 'A chart',
}
const quote = {
  id_str: '2125315491522650299',
  text: 'You can now install Claude artifacts as desktop apps.',
  display_text_range: [0, 53],
  created_at: '2026-11-24T19:47:54.000Z',
  user: user('ClaudeDevs', 'ClaudeDevs'),
  entities: {},
  mediaDetails: [photo],
}
const post = (extra = {}) => ({
  text: 'I told you they will eat everything',
  display_text_range: [0, 35],
  created_at: '2026-11-25T08:33:16.000Z',
  user: user('Levels', 'levelsio'),
  entities: {},
  conversation_count: 212,
  favorite_count: 4421,
  quoted_tweet: quote,
  mediaDetails: [photo],
  ...extra,
})

beforeEach(() => {
  getTweet.mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

const thread = async (ids: string[]) =>
  renderToStaticMarkup(await TweetThread({ posts: ids.map((id) => ({ id, url: `https://x.com/levelsio/status/${id}` })) }))

describe('tweet comment variant', () => {
  it('shows only the author and their own words, with likes and replies', async () => {
    getTweet.mockResolvedValue(post())
    const out = await thread([ID])
    expect(out).toContain('Levels')
    expect(out).toContain('@levelsio')
    expect(out).toContain('I told you they will eat everything')
    expect(out).toContain('212 replies')
    expect(out).toContain('4421 likes')
    expect(out).toContain('Verified account')
    expect(out).toContain('Comments from X')
  })

  it('has no quoted post, media, date row or caption', async () => {
    getTweet.mockResolvedValue(post())
    const out = await thread([ID])
    expect(out).not.toContain('ClaudeDevs')
    expect(out).not.toContain('desktop apps')
    expect(out).not.toContain('photo.jpg')
    expect(out).not.toContain('Nov 25, 2026')
    expect(out).not.toContain('figcaption')
  })

  it('keeps one small X mark per comment, plus one in the thread label', async () => {
    getTweet.mockResolvedValue(post())
    expect((await thread([ID])).match(/M18\.244 2\.25/g)).toHaveLength(2)
  })

  it('links each comment to its post in a new tab, with the screen reader hint', async () => {
    getTweet.mockResolvedValue(post())
    const out = await thread([ID])
    expect(out).toContain(`href="${URL_}" target="_blank" rel="noopener noreferrer"`)
    expect(out).toContain('(opens in a new tab)')
  })

  it('draws consecutive comments as one thread joined by a line', async () => {
    getTweet.mockResolvedValue(post())
    const out = await thread([ID, OTHER])
    expect(out.match(/<section/g)).toHaveLength(1)
    expect(out.match(/<article/g)).toHaveLength(2)
    // One line under the first avatar, one stub above the second.
    expect(out.match(/w-0\.5/g)).toHaveLength(2)
  })

  it('falls back to a plain link row for a comment that cannot be loaded', async () => {
    getTweet.mockResolvedValue(undefined)
    const out = await thread([ID])
    expect(out).not.toContain('<article')
    expect(out).toContain(`href="${URL_}"`)
    expect(out).toContain('View this post on X<span')
  })

  it('folds comment blocks of a body into a thread and leaves a card block as a card', () => {
    const block = (id: string, variant?: string) => ({ _type: 'tweet', _key: id, url: `https://x.com/a/status/${id}`, variant })
    const out = JSON.stringify(PortableTextRenderer({ value: [block('1', 'comment'), block('2', 'comment'), block('3')] }))
    expect(out).toContain('tweetThread')
    expect(out).not.toContain('"hideMedia"')
  })

  it('renders nothing for a comment with an unusable URL', () => {
    const out = renderToStaticMarkup(
      createElement(PortableTextRenderer, { value: [{ _type: 'tweet', _key: 'b', url: 'https://example.com/x', variant: 'comment' }] }),
    )
    expect(out).toBe('')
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

describe('cut-off posts', () => {
  const cut = { quoted_tweet: undefined, text: 'It came back with a spinning', display_text_range: [0, 28], note_tweet: { id: 'abc' } }

  it('ends the text with an ellipsis when the payload flags a long post, in the card and as a comment', async () => {
    getTweet.mockResolvedValue(post(cut))
    expect(renderToStaticMarkup(await TweetCard({ id: ID, url: URL_, caption: '' }))).toContain('with a spinning…')
    expect(await thread([ID])).toContain('with a spinning…')
  })

  it('leaves a whole post alone', async () => {
    getTweet.mockResolvedValue(post({ quoted_tweet: undefined }))
    expect(renderToStaticMarkup(await TweetCard({ id: ID, url: URL_, caption: '' }))).not.toContain('…')
  })

  it('puts the ellipsis after a trailing link as plain text', () => {
    const out = tweetSegments('go @sama', [0, 8], { user_mentions: [{ indices: [3, 8] }] }, undefined, true)
    expect(out.at(-1)).toEqual({ text: '…', link: false })
  })

  it('adds nothing to an empty post, and reads the flag from note_tweet', () => {
    expect(tweetSegments('', [0, 0], {}, undefined, true)).toEqual([])
    expect(isTruncated({ note_tweet: { id: 'x' } })).toBe(true)
    expect(isTruncated({})).toBe(false)
  })
})
