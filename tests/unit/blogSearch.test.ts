import { describe, expect, it } from 'vitest'
import { matchesQuery, normalize } from '@/lib/blog-search'

const post = {
  title: 'Why I Build My Desktop Apps Native First',
  excerpt: 'For the small tools I leave running all day, memory matters.',
  topics: ['engineering'],
  tags: ['ai-coding', 'Rust'],
}

describe('blog search', () => {
  it('matches everything on an empty or blank query', () => {
    expect(matchesQuery(post, '')).toBe(true)
    expect(matchesQuery(post, '   ')).toBe(true)
  })

  it('looks in the title, excerpt, topics and tags, ignoring case', () => {
    expect(matchesQuery(post, 'DESKTOP')).toBe(true)
    expect(matchesQuery(post, 'memory')).toBe(true)
    expect(matchesQuery(post, 'engineering')).toBe(true)
    expect(matchesQuery(post, 'rust')).toBe(true)
  })

  it('needs every word, in any order, and takes part of a word', () => {
    expect(matchesQuery(post, 'native desktop')).toBe(true)
    expect(matchesQuery(post, 'nativ')).toBe(true)
    expect(matchesQuery(post, 'native python')).toBe(false)
  })

  it('reads hyphens and accents loosely', () => {
    expect(matchesQuery(post, 'ai coding')).toBe(true)
    expect(matchesQuery(post, 'ai-coding')).toBe(true)
    expect(normalize('Café-Crème')).toBe('cafe creme')
  })

  it('copes with a post missing fields', () => {
    expect(matchesQuery({ title: 'Only a title' }, 'title')).toBe(true)
    expect(matchesQuery({}, 'x')).toBe(false)
  })
})
