import { describe, expect, it } from 'vitest'
import { parseYouTubeId, youTubeEmbedUrl } from '@/lib/youtube'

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

  it('adds muted, looping, inline autoplay (loop needs playlist=<id>) only when asked', () => {
    expect(youTubeEmbedUrl(ID, { autoplay: false })).toBe(`https://www.youtube-nocookie.com/embed/${ID}`)
    expect(youTubeEmbedUrl(ID, { autoplay: true })).toBe(
      `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&mute=1&loop=1&playlist=${ID}&playsinline=1`,
    )
  })
})
