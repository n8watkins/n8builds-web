import { describe, expect, it } from 'vitest'
import { parseYouTubeId, parseYouTubeStart, youTubeEmbedUrl, youTubeCommand, youTubePlayerState } from '@/lib/youtube'

const ID = 'vBDP--QD_Og'

describe('parseYouTubeId', () => {
  it.each([
    [`https://www.youtube.com/watch?v=${ID}`],
    [`https://youtube.com/watch?v=${ID}&t=42s`],
    [`https://www.youtube.com/watch?list=PL1&v=${ID}&feature=share`],
    [`https://m.youtube.com/watch?v=${ID}`],
    [`https://youtu.be/${ID}`],
    [`https://youtu.be/${ID}?si=abc&t=3`],
    [`https://www.youtube.com/embed/${ID}`],
    [`https://www.youtube-nocookie.com/embed/${ID}?start=5`],
    [`https://www.youtube.com/shorts/${ID}`],
    [`  https://www.youtube.com/watch?v=${ID}  `],
  ])('finds the id in %s', (url) => {
    expect(parseYouTubeId(url)).toBe(ID)
  })

  it.each([
    [''],
    ['not a url'],
    ['https://www.youtube.com/watch'],
    ['https://www.youtube.com/watch?v=short'],
    ['https://www.youtube.com/'],
    [`https://evil.example/watch?v=${ID}`],
    [`https://youtube.com.evil.example/watch?v=${ID}`],
    [`javascript:alert(1)//youtu.be/${ID}`],
    [`ftp://youtu.be/${ID}`],
    [`https://vimeo.com/${ID}`],
  ])('returns null for %j', (url) => {
    expect(parseYouTubeId(url)).toBeNull()
  })

  it('returns null for non-strings', () => {
    expect(parseYouTubeId(undefined)).toBeNull()
    expect(parseYouTubeId(null)).toBeNull()
    expect(parseYouTubeId(42)).toBeNull()
  })
})

describe('youTubeEmbedUrl', () => {
  it('uses the no-cookie embed origin', () => {
    expect(youTubeEmbedUrl(ID)).toBe(`https://www.youtube-nocookie.com/embed/${ID}`)
  })

  it('adds muted, looping, inline mode with the player API (loop needs playlist=<id>) only when asked, never autoplay=1', () => {
    expect(youTubeEmbedUrl(ID, { autoplay: false })).toBe(`https://www.youtube-nocookie.com/embed/${ID}`)
    expect(youTubeEmbedUrl(ID, { autoplay: true })).toBe(
      `https://www.youtube-nocookie.com/embed/${ID}?mute=1&loop=1&playlist=${ID}&playsinline=1&enablejsapi=1`,
    )
  })
})

describe('youTubeEmbedUrl start', () => {
  it('adds start, alone or with autoplay', () => {
    expect(youTubeEmbedUrl(ID, { start: 500 })).toBe(`https://www.youtube-nocookie.com/embed/${ID}?start=500`)
    expect(youTubeEmbedUrl(ID, { autoplay: true, start: 500 })).toBe(
      `https://www.youtube-nocookie.com/embed/${ID}?mute=1&loop=1&playlist=${ID}&playsinline=1&enablejsapi=1&start=500`,
    )
  })
  it('ignores null, zero, negative and fractional starts', () => {
    for (const start of [null, undefined, 0, -5, 1.5, NaN]) {
      expect(youTubeEmbedUrl(ID, { start })).toBe(`https://www.youtube-nocookie.com/embed/${ID}`)
    }
  })
})

describe('parseYouTubeStart', () => {
  const W = `https://www.youtube.com/watch?v=${ID}`
  it.each([
    [`${W}&t=500`, 500],
    [`${W}&t=500s`, 500],
    [`${W}&t=8m20s`, 500],
    [`${W}&t=1h2m3s`, 3723],
    [`${W}&t=2m`, 120],
    [`${W}&t=1h`, 3600],
    [`${W}&start=500`, 500],
    [`https://www.youtube.com/watch?t=500&v=${ID}`, 500],
    [`https://youtu.be/${ID}?t=500`, 500],
    [`https://youtu.be/${ID}?t=8m20s`, 500],
    [`${W}#t=500`, 500],
    [`${W}#t=1m5s`, 65],
    [`https://www.youtube.com/embed/${ID}?start=42`, 42],
  ])('%s -> %s', (url, expected) => {
    expect(parseYouTubeStart(url)).toBe(expected)
  })
  it.each([W, `${W}&t=0`, `${W}&t=0s`, `${W}&t=`, `${W}&t=abc`, `${W}&t=-5`, `${W}&t=1.5`, `${W}&t=5x`, `${W}&t=99999999999999999999`, 'nope', ''])(
    'ignores %s',
    (url) => {
      expect(parseYouTubeStart(url)).toBeNull()
    },
  )
  it('ignores non-strings', () => {
    expect(parseYouTubeStart(undefined)).toBeNull()
    expect(parseYouTubeStart(5)).toBeNull()
  })
})

describe('youTubeCommand and youTubePlayerState', () => {
  it('builds the postMessage commands', () => {
    expect(JSON.parse(youTubeCommand('playVideo'))).toEqual({ event: 'command', func: 'playVideo', args: [] })
    expect(JSON.parse(youTubeCommand('pauseVideo')).func).toBe('pauseVideo')
  })

  it.each([
    [JSON.stringify({ event: 'infoDelivery', info: { playerState: 1 } }), 1],
    [JSON.stringify({ event: 'infoDelivery', info: { playerState: 2 } }), 2],
    [JSON.stringify({ event: 'onStateChange', info: 1 }), 1],
    [JSON.stringify({ event: 'infoDelivery', info: { currentTime: 3 } }), null],
    [JSON.stringify({ event: 'onReady' }), null],
    ['not json', null],
    [42, null],
    [null, null],
  ])('reads the player state from %j', (data, expected) => {
    expect(youTubePlayerState(data)).toBe(expected)
  })
})
