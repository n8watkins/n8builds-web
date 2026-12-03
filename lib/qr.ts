import { encode } from 'uqr'

export interface QrSvg {
  /** Modules per side, quiet zone included: the SVG's viewBox is 0 0 size size. */
  size: number
  /** One path drawing every dark module, in viewBox units. */
  path: string
}

/**
 * A QR code as one SVG path, made on the server (no QR service, nothing
 * loaded in the browser). `border` is the quiet zone in modules: 4 is the
 * standard's minimum.
 */
export function qrSvg(text: string, { ecc = 'M', border = 4 }: { ecc?: 'L' | 'M' | 'Q' | 'H'; border?: number } = {}): QrSvg {
  const { data, size } = encode(text, { ecc, border })
  let path = ''
  data.forEach((row, y) => {
    // Runs of dark modules become one rectangle each, so the path stays short.
    let x = 0
    while (x < size) {
      if (!row[x]) {
        x++
        continue
      }
      const start = x
      while (x < size && row[x]) x++
      path += `M${start} ${y}h${x - start}v1H${start}z`
    }
  })
  return { size, path }
}
