import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const getTweet = vi.hoisted(() => vi.fn())
vi.mock('react-tweet/api', () => ({ getTweet }))
vi.mock('react-tweet', () => ({
  EmbeddedTweet: ({ tweet }: { tweet: { text: string } }) => createElement('article', { 'data-card': '' }, tweet.text),
}))
vi.mock('react-tweet/theme.css', () => ({}))

import { PortableTextRenderer } from '@/components/blog/portable-text'
import { TweetCard } from '@/components/blog/tweet-card'

const ID = '2125508105262043195'
const URL_ = `https://x.com/levelsio/status/${ID}`
const html = async (props: { caption?: string } = {}) =>
  renderToStaticMarkup(await TweetCard({ id: ID, url: URL_, caption: props.caption ?? '' }))

beforeEach(() => {
  getTweet.mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('TweetCard', () => {
  it('shows the card with a caption under it', async () => {
    getTweet.mockResolvedValue({ text: 'I told you they will eat everything' })
    const out = await html({ caption: 'Levels on the launch' })
    // A User-Agent is required: the endpoint answers 400 without one, as a Worker's fetch sends none.
    expect(getTweet).toHaveBeenCalledWith(
      ID,
      expect.objectContaining({ signal: expect.anything(), headers: { 'User-Agent': expect.stringContaining('n8builds') } }),
    )
    expect(out).toContain('data-card')
    expect(out).toContain('I told you they will eat everything')
    expect(out).toContain('post-tweet')
    expect(out).toContain('<figcaption')
    expect(out).toContain('Levels on the launch')
  })

  it('has no caption element when none is given', async () => {
    getTweet.mockResolvedValue({ text: 'hi' })
    expect(await html()).not.toContain('figcaption')
  })

  it('falls back to a plain link for a deleted or protected post (nothing returned)', async () => {
    getTweet.mockResolvedValue(undefined)
    const out = await html({ caption: 'Levels on the launch' })
    expect(out).not.toContain('data-card')
    expect(out).toContain(`href="${URL_}"`)
    expect(out).toContain('rel="noopener noreferrer"')
    expect(out).toContain('Levels on the launch<span class="sr-only"> (opens in a new tab)</span></a>')
  })

  it('falls back to a plain link when the endpoint fails or hangs, with a default label', async () => {
    getTweet.mockRejectedValue(new Error('Failed to fetch tweet'))
    const out = await html()
    expect(out).not.toContain('data-card')
    expect(out).toContain(`href="${URL_}"`)
    expect(out).toContain('View this post on X<span')
  })
})

describe('PortableTextRenderer tweet block', () => {
  const render = (...blocks: object[]) => renderToStaticMarkup(createElement(PortableTextRenderer, { value: blocks }))

  it.each([[undefined], [''], ['https://example.com/post'], ['javascript:alert(1)'], ['https://x.com/levelsio']])(
    'renders nothing for url %j',
    (url) => {
      expect(render({ _type: 'tweet', _key: 't', url })).toBe('')
    },
  )
})
