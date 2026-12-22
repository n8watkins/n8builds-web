import { readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Pulse's and Traybay's clips of their own windows (owner, 2026-12-21,
 * /preview/app-tours-2): small enough for the homepage, silent by construction,
 * and exactly the shape their frames are drawn at (DesktopAppsClips), so
 * nothing is cropped.
 */
const CLIPS = [
  { app: 'pulse', width: 1140, height: 1860 },
  { app: 'traybay', width: 1140, height: 1200 },
]
const component = readFileSync(path.join(process.cwd(), 'components/sections/DesktopAppsClips.tsx'), 'utf8')

describe.each(CLIPS)("$app's clip", ({ app, width, height }) => {
  const file = (name: string) => path.join(process.cwd(), 'public/builds', app, name)

  it('stays under 1.5 MB in each format, and the poster is small', () => {
    for (const name of ['clip-app.webm', 'clip-app.mp4']) expect(statSync(file(name)).size, name).toBeLessThan(1.5 * 1024 * 1024)
    expect(statSync(file('clip-app-poster.webp')).size).toBeLessThan(120 * 1024)
  })

  it('has no audio track', () => {
    const mp4 = readFileSync(file('clip-app.mp4'))
    // Each track's 'hdlr' box names its kind: 'vide' for video, 'soun' for audio.
    const handlers: string[] = []
    for (let i = mp4.indexOf('hdlr'); i !== -1; i = mp4.indexOf('hdlr', i + 4)) handlers.push(mp4.toString('latin1', i + 12, i + 16))
    expect(handlers).toContain('vide')
    expect(handlers).not.toContain('soun')
    const webm = readFileSync(file('clip-app.webm')).toString('latin1')
    expect(webm).toContain('V_VP9')
    expect(webm).not.toMatch(/A_(OPUS|VORBIS|AAC|MPEG|PCM)/)
  })

  it('is the shape of its frame', () => {
    const mp4 = readFileSync(file('clip-app.mp4'))
    // The 'avc1' sample entry: width and height are 16-bit, 28 bytes after its name.
    const avc1 = mp4.indexOf('avc1', mp4.indexOf('stsd'))
    expect([mp4.readUInt16BE(avc1 + 28), mp4.readUInt16BE(avc1 + 30)]).toEqual([width, height])
    expect(component).toContain(`aspect-[${width}/${height}]`)
  })
})
