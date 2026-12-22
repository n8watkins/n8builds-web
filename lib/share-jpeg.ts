import { logger } from '@/lib/logger'

/**
 * A share card with a picture in it, as a JPEG: next/og only writes PNG, and a
 * PNG of a photo is up to ten times the size, more than some apps will fetch
 * for a preview. The words on it stay sharp (full color detail, high quality).
 *
 * For cards made at build time only. sharp is a native module that a Worker
 * can't load, so its name is kept from the bundler: it never reaches the Worker
 * bundle, and where it can't be loaded the card goes out as the PNG it was.
 */
export async function asJpeg(card: Response): Promise<Response> {
  const png = await card.arrayBuffer()
  try {
    const name = 'sharp'
    const { default: sharp } = (await import(/* turbopackIgnore: true */ name)) as typeof import('sharp')
    const jpeg = await sharp(Buffer.from(png)).jpeg({ quality: 88, chromaSubsampling: '4:4:4', mozjpeg: true }).toBuffer()
    const headers = new Headers(card.headers)
    headers.set('content-type', 'image/jpeg')
    return new Response(new Uint8Array(jpeg), { headers })
  } catch (error) {
    logger.warn('[share-jpeg] kept the PNG:', error)
    return new Response(png, { headers: card.headers })
  }
}
