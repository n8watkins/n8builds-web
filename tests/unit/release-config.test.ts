// The release settings of this repo (.release.json).
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const config = JSON.parse(readFileSync('.release.json', 'utf8'))

describe('releases', () => {
  it('dates releases in Los Angeles and checks with the Node version CI uses', () => {
    expect(config.timeZone).toBe('America/Los_Angeles')
    expect(readFileSync('.github/workflows/ci.yml', 'utf8')).toContain(`node-version: ${config.node}`)
  })

  it('are cut by hand: nothing releases on a schedule', () => {
    expect(config).not.toHaveProperty('train')
    expect(existsSync('.github/workflows/release-train.yml')).toBe(false)
  })
})
