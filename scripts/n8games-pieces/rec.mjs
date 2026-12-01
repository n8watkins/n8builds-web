// Records a page as a silent clip: Chrome's screencast frames (CDP), each kept with its time, then
// laid out at a constant 30 fps by ffmpeg, the loop's seam crossfaded, and encoded as the pieces'
// stage plays them (VP9 WebM, H.264 MP4 and a WebP poster).
//
// The recorder the first robot and slime clips were made with (2026-11-16, in a throwaway party
// games worktree, never committed), kept here so the next re-record starts from it.
//
//   const take = await startTake(page, { dir, maxWidth, maxHeight });
//   ... drive the page ...
//   const frames = await take.stop();     // [{ file, t }]
//   encode(frames, { out, vf, width, height, from, to, poster });
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export async function startTake(page, { dir, maxWidth = 2560, maxHeight = 1600, quality = 92 }) {
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const cdp = await page.context().newCDPSession(page)
  const frames = []
  let n = 0
  let t0 = null
  cdp.on('Page.screencastFrame', async (f) => {
    const t = f.metadata.timestamp
    if (t0 === null) t0 = t
    const file = join(dir, `f${String(n++).padStart(5, '0')}.jpg`)
    writeFileSync(file, Buffer.from(f.data, 'base64'))
    frames.push({ file, t: t - t0, abs: t })
    try {
      await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId })
    } catch {}
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality, maxWidth, maxHeight, everyNthFrame: 1 })
  return {
    /** Seconds since the first frame. */
    now: () => (t0 === null ? 0 : Date.now() / 1000 - t0),
    async stop() {
      // A still page sends no frames: the last one is held until the take stops.
      const end = Date.now() / 1000
      await cdp.send('Page.stopScreencast')
      await new Promise((r) => setTimeout(r, 200))
      const last = frames[frames.length - 1]
      if (last && end - t0 > last.t) frames.push({ file: last.file, t: end - t0, abs: end })
      return frames
    },
  }
}

/** Frames a second over a stretch of a take, and the longest gap between two frames (ms). */
export function frameRate(frames, from = 0, to = Infinity) {
  const list = frames.filter((f) => f.t >= from && f.t <= to)
  if (list.length < 2) return { fps: 0, worstGapMs: Infinity }
  let worst = 0
  for (let i = 1; i < list.length; i++) worst = Math.max(worst, list[i].t - list[i - 1].t)
  return { fps: +((list.length - 1) / (list.at(-1).t - list[0].t)).toFixed(1), worstGapMs: Math.round(worst * 1000) }
}

/**
 * Lays the frames between `from` and `to` (seconds of the take) at 30 fps and encodes the clip.
 * `vf` is an ffmpeg filter chain applied before the scale (a crop, say).
 */
export function encode(frames, { out, from = 0, to = Infinity, width, height, vf = '', fade = 0.6, poster = 0, crf = 34, mp4crf = 27 }) {
  const list = frames.filter((f) => f.t >= from && f.t <= to)
  if (list.length < 2) throw new Error('no frames in range')
  const concat = list.map((f, i) => `file '${f.file}'\nduration ${(i < list.length - 1 ? list[i + 1].t - f.t : 1 / 30).toFixed(4)}`).join('\n')
  const listFile = `${out}.frames.txt`
  writeFileSync(listFile, concat + `\nfile '${list[list.length - 1].file}'\n`)
  const dur = list[list.length - 1].t - list[0].t
  const chain = [vf, `scale=${width}:${height}:flags=lanczos`, 'fps=30', 'format=yuv420p'].filter(Boolean).join(',')
  const master = `${out}.master.mp4`
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-vf', chain, '-c:v', 'libx264', '-crf', '12', '-preset', 'slow', '-an', master])
  return finish(master, dur, { out, fade, poster, crf, mp4crf, frames: list.length })
}

/** From a master clip: the loop's crossfade, then WebM, MP4 and the poster. */
export function finish(master, dur, { out, fade = 0.6, poster = 0, crf = 34, mp4crf = 27, frames = 0 }) {
  // The loop: the last `fade` seconds crossfade into the first, so the seam does not jump.
  let looped = master
  if (fade > 0) {
    looped = `${out}.loop.mp4`
    const d = dur - fade
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-i', master, '-filter_complex',
      `[0:v]split[a][b];[a]trim=start=${fade},setpts=PTS-STARTPTS[main];[b]trim=end=${fade},setpts=PTS-STARTPTS[head];[main][head]xfade=transition=fade:duration=${fade}:offset=${(d - fade).toFixed(3)},format=yuv420p[v]`,
      '-map', '[v]', '-c:v', 'libx264', '-crf', '12', '-preset', 'slow', '-an', looped,
    ])
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', looped, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', String(crf), '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', '-an', `${out}.webm`])
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', looped, '-c:v', 'libx264', '-crf', String(mp4crf), '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `${out}.mp4`])
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(poster), '-i', looped, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', `${out}-poster.webp`])
  return { dur, frames, looped }
}
