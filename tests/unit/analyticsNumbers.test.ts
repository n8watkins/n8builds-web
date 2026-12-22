import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isSeen } from '@/hooks/useSectionTracking'
import { trackWebVital } from '@/lib/analytics'

vi.mock('@/lib/consent', () => ({ getConsent: () => ({ state: 'granted' }) }))

const rect = (height: number) => ({ height }) as DOMRectReadOnly
const entry = (ratio: number, height: number, screen = 675) => ({
  isIntersecting: true,
  intersectionRatio: ratio,
  intersectionRect: rect(height),
  rootBounds: rect(screen),
})

describe('a section counts as seen', () => {
  it('when 30% of it is on screen', () => {
    expect(isSeen(entry(0.3, 60))).toBe(true)
    expect(isSeen(entry(0.2, 60))).toBe(false)
  })

  it('when it fills 30% of the screen, however long it is', () => {
    // A section of 6,000px on a phone: a full screen of it is only 11%.
    expect(isSeen(entry(675 / 6000, 675))).toBe(true)
    expect(isSeen(entry(100 / 6000, 100))).toBe(false)
  })

  it('never when it is off screen', () => {
    expect(isSeen({ ...entry(0, 0), isIntersecting: false })).toBe(false)
  })
})

describe('web vitals', () => {
  const gtag = vi.fn()
  beforeEach(() => {
    vi.stubGlobal('window', { gtag })
    vi.stubEnv('NEXT_PUBLIC_GA_ID', 'G-TEST')
    gtag.mockClear()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })
  const sent = () => gtag.mock.calls[0]?.[2]

  it('sends the layout-shift score in thousandths, so it is not rounded away', () => {
    trackWebVital({ name: 'CLS', value: 0.1234, delta: 0.05, rating: 'needs-improvement', id: 'a' })
    expect(sent()).toMatchObject({ metric_value: 123, value: 123, metric_delta: 50 })
  })

  it('sends the times in whole milliseconds', () => {
    trackWebVital({ name: 'LCP', value: 1234.6, delta: 1234.6, rating: 'good', id: 'b' })
    expect(sent()).toMatchObject({ metric_value: 1235, value: 1235, metric_delta: 1235 })
  })
})
