import { describe, expect, it } from 'vitest'
import { parseTweet } from '@/lib/tweet'

const ID = '2125508105262043195'
const CANON = { id: ID, url: `https://x.com/levelsio/status/${ID}` }

describe('parseTweet', () => {
  it.each([
    [`https://x.com/levelsio/status/${ID}`],
    [`https://twitter.com/levelsio/status/${ID}`],
    [`https://www.x.com/levelsio/status/${ID}?s=20&t=abc`],
    [`https://mobile.twitter.com/levelsio/status/${ID}`],
    [`http://x.com/levelsio/status/${ID}/`],
    [`https://x.com/levelsio/statuses/${ID}`],
    [`https://x.com/levelsio/status/${ID}/photo/1`],
    [`  https://x.com/levelsio/status/${ID}#top  `],
  ])('finds the post in %s', (url) => {
    expect(parseTweet(url)).toEqual(CANON)
  })

  it('accepts the handle-less /i/web/status form', () => {
    expect(parseTweet(`https://x.com/i/web/status/${ID}`)).toEqual({ id: ID, url: `https://x.com/i/status/${ID}` })
    expect(parseTweet(`https://x.com/i/status/${ID}`)).toEqual({ id: ID, url: `https://x.com/i/status/${ID}` })
  })

  it.each([
    [undefined],
    [null],
    [42],
    [''],
    ['nonsense'],
    ['javascript:alert(1)'],
    ['https://x.com/levelsio'],
    ['https://x.com/levelsio/status/'],
    ['https://x.com/levelsio/status/abc'],
    ['https://x.com/levelsio/likes/123'],
    [`https://x.com/this_handle_is_too_long/status/${ID}`],
    [`https://example.com/levelsio/status/${ID}`],
    [`https://x.com.evil.com/levelsio/status/${ID}`],
    [`https://evil.com/?u=https://x.com/levelsio/status/${ID}`],
    [`https://x.com/levelsio/status/${'1'.repeat(30)}`],
  ])('rejects %j', (url) => {
    expect(parseTweet(url)).toBeNull()
  })
})
