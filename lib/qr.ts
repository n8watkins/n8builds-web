import { encode } from 'uqr'

export interface QrSvg {
  /** Modules per side, quiet zone included: the SVG's viewBox is 0 0 size size. */
  size: number
  /** One path drawing every dark module outside the eyes and the hole, in viewBox units. */
  path: string
  /** The top-left corner of each of the three 7x7 finder patterns ("eyes"), for a renderer that draws them itself. */
  eyes: [number, number][]
  /** The square left empty in the middle for a logo, or null. */
  hole: { at: number; size: number } | null
}

/**
 * A QR code as one SVG path, made on the server (no QR service, nothing
 * loaded in the browser). `border` is the quiet zone in modules: 4 is the
 * standard's minimum.
 *
 * `hole` leaves a square of that many modules empty in the middle, for a
 * logo. The code's error correction has to make up for what the hole hides,
 * so keep the hole well under half of what the level can recover (L 7%,
 * M 15%, Q 25%, H 30% of the code) and clear of the alignment patterns;
 * tests/unit/card.test.ts holds the two codes on /card/show to that.
 */
export function qrSvg(text: string, { ecc = 'M', border = 4, hole = 0 }: { ecc?: 'L' | 'M' | 'Q' | 'H'; border?: number; hole?: number } = {}): QrSvg {
  const { data, size } = encode(text, { ecc, border })
  const modules = size - border * 2
  const eyes: [number, number][] = [
    [border, border],
    [border + modules - 7, border],
    [border, border + modules - 7],
  ]
  const holeAt = Math.round((size - hole) / 2)
  const skipped = (x: number, y: number) =>
    eyes.some(([ex, ey]) => x >= ex && x < ex + 7 && y >= ey && y < ey + 7) || (hole > 0 && x >= holeAt && x < holeAt + hole && y >= holeAt && y < holeAt + hole)
  let path = ''
  data.forEach((row, y) => {
    // Runs of dark modules become one rectangle each, so the path stays short.
    let x = 0
    while (x < size) {
      if (!row[x] || skipped(x, y)) {
        x++
        continue
      }
      const start = x
      while (x < size && row[x] && !skipped(x, y)) x++
      path += `M${start} ${y}h${x - start}v1H${start}z`
    }
  })
  return { size, path, eyes, hole: hole > 0 ? { at: holeAt, size: hole } : null }
}
