import { describe, expect, it, vi } from 'vitest'

/**
 * lib/sentry/init.ts: what the browser SDK records. The privacy page says a
 * recording is sent only when an error happens, so these rates must keep it true.
 */
const init = vi.fn()
vi.mock('@sentry/nextjs', () => ({ init, getClient: () => undefined, addIntegration: vi.fn() }))
vi.mock('@sentry/replay', () => ({ replayIntegration: vi.fn() }))

describe('Sentry Session Replay', () => {
  it('records no ordinary visit, and every visit that hits an error', async () => {
    vi.stubGlobal('window', { location: { href: 'https://n8builds.dev/' } })
    await import('@/lib/sentry/init')
    expect(init).toHaveBeenCalledWith(expect.objectContaining({ replaysSessionSampleRate: 0, replaysOnErrorSampleRate: 1 }))
  })
})
